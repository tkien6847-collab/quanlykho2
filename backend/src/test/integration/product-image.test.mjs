import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { testClient } from "./test-client.mjs";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/WZkAAAAASUVORK5CYII=", "base64");
const mockPort = process.env.WMS_TEST_CLOUDINARY_PORT;

function parts(product, content, remove = false) {
  const form = new FormData();
  form.append("hangHoa", new Blob([JSON.stringify(product)], { type: "application/json" }));
  if (content !== undefined) form.append("anh", new Blob([content], { type: "image/png" }), "product.png");
  if (remove) form.append("xoaAnh", "true");
  return form;
}

test("product images through multipart create, edit and delete", async (t) => {
  const { api, manager, tag } = await testClient();
  const category = await api("POST", "danh-muc", manager, { tenDM: "Ảnh " + tag }, 201);
  const data = { tenHH: "Sản phẩm " + tag, donViTinh: "Hộp", donGia: 15, tenDM: category.tenDM, trangThai: "Hoạt động" };
  const create = (body, status = 201) => api("POST", "hang-hoa", manager, body, status);
  const oldUrl = "https://example.test/legacy.jpg";
  const legacy = await create({ ...data, maHH: "legacy-" + tag, hinhAnh: oldUrl });
  const path = "hang-hoa/" + legacy.maHH;
  const edit = (body, status) => api("PUT", path, manager, body, status);
  const saved = async () => (await api("GET", "hang-hoa", manager)).find(p => p.maHH === legacy.maHH);
  assert.equal((await edit(parts(data))).hinhAnh, oldUrl);
  await api("POST", "hang-hoa", null, parts(data, png), 401);
  await edit(parts(data, Buffer.alloc(0)), 400);
  await edit(parts(data, Buffer.from("text")), 400);
  await edit(parts(data, Buffer.alloc(50 * 1024 * 1024 + 1)), 400);
  assert.equal((await saved()).hinhAnh, oldUrl);
  if (!mockPort) {
    const error = await edit(parts(data, png), 503);
    assert.match(error.message, /Cloudinary/);
    assert.equal((await saved()).hinhAnh, oldUrl);
    assert.equal((await create(parts({ ...data, maHH: "img-" + tag }))).hinhAnh, null);
    return;
  }

  const assets = new Set();
  let failUpload = false;
  const server = createServer(async (req, res) => {
    try {
      assert.match(req.url, /^\/v1_1\/wms-test\/image\/(upload|destroy)$/);
      const request = new Request("http://localhost" + req.url, { method: "POST", headers: req.headers, body: req, duplex: "half" });
      const fields = await request.formData();
      const id = fields.get("public_id");
      assert.match(id, /^quan-ly-kho\/hang-hoa\/[a-f\d-]+$/);
      assert.equal(fields.get("api_key"), "test-key");
      const signature = fields.get("signature");
      assert.ok(fields.get("timestamp"));
      const parameters = [...fields.entries()]
        .filter(([key]) => !["api_key", "file", "signature"].includes(key))
        .map(([key, value]) => key + "=" + value).sort().join("&");
      const algorithm = signature.length === 64 ? "sha256" : "sha1";
      assert.equal(signature, createHash(algorithm).update(parameters + "test-secret").digest("hex"));
      res.setHeader("Content-Type", "application/json");
      if (req.url.endsWith("/destroy")) {
        res.end(JSON.stringify({ result: assets.delete(id) ? "ok" : "not found" }));
      } else if (failUpload) {
        // Simulate an asset written before the provider returned an error.
        assets.add(id);
        res.writeHead(503).end(JSON.stringify({ error: { message: "Simulated storage failure" } }));
      } else {
        assert.deepEqual(Buffer.from(await fields.get("file").arrayBuffer()), png);
        assets.add(id);
        res.end(JSON.stringify({ public_id: id, secure_url: "https://res.cloudinary.com/wms-test/image/upload/v1/" + id + ".png" }));
      }
    } catch (e) {
      t.diagnostic(e.stack);
      res.writeHead(500).end();
    }
  });
  server.listen(Number(mockPort), "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const product = await create(parts({ ...data, maHH: "img-" + tag }, png));
  assert.equal(assets.size, 1);
  await api("DELETE", "hang-hoa/" + product.maHH, manager, undefined, 204);
  assert.equal(assets.size, 0);
  const first = await edit(parts(data, png));
  assert.equal((await saved()).hinhAnh, first.hinhAnh);
  assert.equal((await edit(parts(data))).hinhAnh, first.hinhAnh);
  assert.equal((await edit({ ...data, hinhAnh: first.hinhAnh })).hinhAnh, first.hinhAnh);
  failUpload = true;
  await edit(parts(data, png), 502);
  assert.equal((await saved()).hinhAnh, first.hinhAnh);
  assert.equal(assets.size, 1);
  failUpload = false;
  const next = await edit(parts(data, png));
  assert.notEqual(next.hinhAnh, first.hinhAnh);
  assert.equal(assets.size, 1);
  assert.equal((await edit(parts(data, undefined, true))).hinhAnh, null);
  assert.equal((await saved()).hinhAnh, null);
  assert.equal(assets.size, 0);
});
