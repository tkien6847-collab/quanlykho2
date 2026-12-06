import assert from "node:assert/strict";
import { test } from "node:test";
import { testClient } from "./test-client.mjs";

test("manual and generated SKUs survive edits and duplicate creates", async () => {
  const { api, manager, tag } = await testClient();
  // A numeric suffix isolates fixtures without affecting the initials.
  const suffix = Date.now();
  const category = await api("POST", "danh-muc", manager, { tenDM: "Đồ điện tử " + suffix }, 201);
  const body = { maHH: " ", tenHH: "Máy tính 2026", donViTinh: "Bộ", donGia: 100, maDM: category.maDM };
  const generated = await api("POST", "hang-hoa", manager, body, 201);
  const path = "hang-hoa/" + encodeURIComponent(generated.maHH);
  try {
    assert.equal(generated.maHH, "SP-ĐĐT-MT");
    await api("POST", "hang-hoa", manager, body, 400);
    const edited = await api("PUT", path, manager, { ...generated, tenHH: "Máy xách tay" });
    assert.equal(edited.maHH, generated.maHH);
    const custom = await api("POST", "hang-hoa", manager, { ...body, maHH: "Kho-" + tag }, 201);
    assert.equal(custom.maHH, "Kho-" + tag);
    await api("DELETE", "hang-hoa/" + custom.maHH, manager, undefined, 204);
  } finally {
    await api("DELETE", path, manager, undefined, 204);
  }
});
