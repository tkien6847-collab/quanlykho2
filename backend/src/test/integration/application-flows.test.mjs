import assert from "node:assert/strict";
import { test } from "node:test";
import { testClient } from "./test-client.mjs";

test("logout invalidates the previous bearer token but allows a fresh login", async () => {
  const { api, request, login, manager, tag } = await testClient();
  const identity = await api("GET", "auth/me", manager);
  const logout = await request("POST", "auth/logout", manager);
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie") ?? "", /accessToken=;/);
  await logout.text();
  await api("GET", "auth/me", manager, undefined, 401);
  const freshToken = await login(identity.tenDangNhap, "Local-test-" + tag);
  assert.equal((await api("GET", "auth/me", freshToken)).tenDangNhap, identity.tenDangNhap);
});

test("accounts, employee directory, accountant profile and reports", async () => {
  const { api, login, admin, manager, credentials, tag } = await testClient();
  const person = { hoTen: "Nhân sự " + tag, chucVu: "Thủ kho" };
  const employee = await api("POST", "nhan-vien", manager, person, 201);
  const path = "nhan-vien/" + employee.maNV;
  const updated = await api("PUT", path, manager, { ...person, diaChi: "Kho A" });
  assert.equal(updated.diaChi, "Kho A");
  const account = credentials("staff");
  await api("POST", "nhan-vien/tai-khoan", manager, { ...account, maNV: employee.maNV }, 201);
  assert.ok((await api("GET", "nhan-vien", manager)).some(p => p.tenDangNhap === account.tenDangNhap));
  const inactive = { trangThai: "Ngừng hoạt động" };
  await api("PATCH", path + "/trang-thai", manager, inactive);
  await api("POST", "auth/login", null, account, 401);
  await api("PATCH", path + "/trang-thai", manager, { trangThai: "Hoạt động" });
  const staff = await login(account.tenDangNhap, account.matKhau);
  assert.equal((await api("GET", "auth/me", staff)).maNV, employee.maNV);
  await api("GET", "nhan-vien", staff, undefined, 403);
  await api("DELETE", path, manager, undefined, 400);
  const user = (await api("GET", "tai-khoan", admin)).find(row => row.tenDangNhap === account.tenDangNhap);
  const userPath = "tai-khoan/" + user.maTK;
  await api("PATCH", userPath + "/trang-thai", admin, inactive);
  await api("PATCH", userPath + "/trang-thai", admin, { trangThai: "Hoạt động" });
  const roles = await api("GET", "tai-khoan/vai-tro", admin);
  const role = roles.find(role => role.tenVaiTro === "Kế toán kho");
  await api("PATCH", userPath + "/vai-tro", admin, { maVaiTro: role.maVaiTro });
  const accountant = await login(account.tenDangNhap, account.matKhau);
  const profile = await api("GET", "auth/me/profile", accountant);
  await api("PUT", "auth/me/profile", accountant, { ...profile, diaChi: "Kho B" });
  assert.equal((await api("GET", "auth/me/profile", accountant)).diaChi, "Kho B");
  await api("GET", "thong-ke", accountant);
  await api("GET", "danh-muc", accountant);
  await api("POST", "danh-muc", accountant, { tenDM: tag }, 403);
  await api("POST", "hang-hoa", accountant, {}, 403);
  for (const mode of ["ngay", "7-ngay", "30-ngay", "thang", "12-thang"]) {
    const chart = await api("GET", "thong-ke/bieu-do?cheDo=" + mode, accountant);
    assert.ok(chart.moc.length > 0);
  }
  await api("DELETE", userPath, admin, undefined, 204);
  await api("DELETE", path, manager, undefined, 204);
});

test("partners, categories, product lookup and rack movement", async () => {
  const { api, manager, credentials, login, tag } = await testClient();
  const staffAccount = credentials("employee");
  await api("POST", "tai-khoan/nhan-vien", manager, staffAccount, 201);
  const staff = await login(staffAccount.tenDangNhap, staffAccount.matKhau);
  const inactive = { trangThai: "Ngừng hoạt động" };
  const active = { trangThai: "Hoạt động" };
  const contact = { soDienThoai: "09" + Date.now().toString().slice(-8), email: tag + "@example.test", diaChi: "Kho A" };
  for (const [resource, id, label] of [["nha-cung-cap", "maNCC", "tenNCC"], ["khach-hang", "maKH", "hoTen"]]) {
    const partner = await api("POST", resource, manager, { ...contact, [label]: tag }, 201);
    const path = resource + "/" + partner[id];
    assert.ok((await api("GET", resource, manager)).some(p => p[id] === partner[id]));
    assert.equal((await api("PATCH", path + "/trang-thai", manager, inactive)).trangThai, inactive.trangThai);
    if (id === "maKH") {
      assert.ok(!(await api("GET", "khach-hang/lua-chon", staff)).some(p => p.maKH === partner.maKH));
    }
    await api("PATCH", path + "/trang-thai", manager, active);
    await api("DELETE", path, manager, undefined, 204);
  }
  const category = await api("POST", "danh-muc", manager, { tenDM: tag }, 201);
  const categoryPath = "danh-muc/" + category.maDM;
  await api("PATCH", categoryPath + "/trang-thai", manager, inactive);
  assert.ok(!(await api("GET", "danh-muc/lua-chon", staff)).some(c => c.maDM === category.maDM));
  await api("PATCH", categoryPath + "/trang-thai", manager, active);
  const rack = await api("POST", "vi-tri-kho/day-ke", manager, {
    maKe: tag, soTang: 2, soOViTang: 3, sucChuaMoiO: 40, danhMucChoPhep: [category.maDM],
  });
  assert.equal(rack.length, 6);
  assert.ok(rack.some(slot => slot.maViTriCode === tag.toUpperCase() + "-T2-03"));
  const rackPath = "vi-tri-kho/day-ke/" + tag;
  const updatedRack = await api("PUT", rackPath, manager, {
    maKe: tag, soTang: 2, soOViTang: 4, sucChuaMoiO: 45, danhMucChoPhep: [category.maDM],
  });
  assert.equal(updatedRack.length, 8);
  assert.ok(updatedRack.some(slot => slot.maViTriCode === tag.toUpperCase() + "-T2-04"));
  const rackSummary = (await api("GET", "vi-tri-kho/day-ke", manager)).find(item => item.maKe === tag.toUpperCase());
  assert.equal(rackSummary.soTang, 2);
  assert.equal(rackSummary.soOViTang, 4);
  assert.equal(rackSummary.sucChuaMoiO, 45);
  assert.deepEqual(rackSummary.danhMucChoPhep, [category.maDM]);
  const product = await api("POST", "hang-hoa", staff, { maHH: "flow-" + tag, tenHH: tag, tenDM: tag, donGia: 25, donViTinh: "Hộp", viTriKe: rack[0].maViTriCode }, 201);
  for (const path of ["hang-hoa/danh-muc/" + category.maDM, "hang-hoa/tra-cuu?" + new URLSearchParams({ tenDanhMuc: tag, trangThai: "Hết hàng" })]) {
    assert.ok((await api("GET", path, staff)).some(p => p.maHH === product.maHH));
  }
  await api("GET", "vi-tri-kho", staff);
  await api("GET", "vi-tri-kho/ton-lo", staff);
  const destination = { maViTriCode: rack[1].maViTriCode, tuViTri: rack[0].maViTriCode };
  const movePath = "vi-tri-kho/hang-hoa/" + product.maHH;
  await api("PATCH", movePath, staff, destination, 403);
  assert.equal((await api("PATCH", movePath, manager, destination)).viTriKe, destination.maViTriCode);
  await api("PUT", rackPath, manager, {
    maKe: tag, soTang: 1, soOViTang: 1, sucChuaMoiO: 45, danhMucChoPhep: [category.maDM],
  }, 400);
  await api("DELETE", rackPath, manager, undefined, 400);
  await api("DELETE", "hang-hoa/" + product.maHH, staff, undefined, 204);
  await api("DELETE", rackPath, manager, undefined, 200);
  assert.ok(!(await api("GET", "vi-tri-kho", staff)).some(s => s.maKe === tag.toUpperCase()));
});
