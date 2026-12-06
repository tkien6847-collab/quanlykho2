import assert from "node:assert/strict";
import { test } from "node:test";
import { testClient } from "./test-client.mjs";

const parallel = task => Promise.all(Array.from({ length: 8 }, (_, i) => task(i)));

async function statusOf(responsePromise) {
  const response = await responsePromise;
  await response.text();
  return response.status;
}

function assertSingleSuccess(statuses, success, conflicts = [400]) {
  assert.equal(statuses.filter(status => status === success).length, 1, JSON.stringify(statuses));
  assert.ok(statuses.every(status => status === success || conflicts.includes(status)), JSON.stringify(statuses));
}

test("concurrent account creation shares one manager role and one employee role", async () => {
  const clients = await parallel(() => testClient());
  const staff = await Promise.all(clients.map(client =>
    client.api("POST", "tai-khoan/nhan-vien", client.manager, client.credentials("staff"), 201)));
  assert.equal(new Set(staff.map(account => account.maTK)).size, clients.length);
  assert.equal(new Set(staff.map(account => account.maVaiTro)).size, 1);
  const { api, admin } = clients[0];
  const roles = await api("GET", "tai-khoan/vai-tro", admin);
  for (const name of ["Quản lý", "Nhân viên"]) {
    assert.equal(roles.filter(role => role.tenVaiTro === name).length, 1);
  }
});

test("concurrent category and rack creation stores one category and one complete rack", async () => {
  const { api, request, manager, tag } = await testClient();
  const statuses = await parallel(i => statusOf(request("POST", "danh-muc", manager, {
    tenDM: i % 2 ? tag.toUpperCase() : tag
  })));
  assertSingleSuccess(statuses, 201);
  const categories = await api("GET", "danh-muc", manager);
  assert.equal(categories.filter(c => c.tenDM.toLowerCase() === tag).length, 1);

  const racks = await parallel(() => statusOf(request("POST", "vi-tri-kho/day-ke", manager, { maKe: tag })));
  assertSingleSuccess(racks, 200, [400, 409]);
  const slots = (await api("GET", "vi-tri-kho", manager)).filter(slot => slot.maKe === tag.toUpperCase());
  assert.equal(slots.length, 20);
  assert.equal(new Set(slots.map(slot => slot.maViTriCode)).size, 20);
});

async function warehouse() {
  const client = await testClient();
  const { api, manager, tag } = client;
  const category = await api("POST", "danh-muc", manager, { tenDM: "Kho " + tag }, 201);
  const rack = await api("POST", "vi-tri-kho/day-ke", manager, { maKe: tag });
  const product = (name, slot) => ({
    maHH: name + "-" + tag,
    tenHH: name + tag, tenDM: category.tenDM, donGia: 10, donViTinh: "Hộp",
    trangThai: "Hoạt động", viTriKe: slot
  });
  return { ...client, product, category, rack };
}

test("product creation and editing each allow only one product to claim an empty slot", async () => {
  const { api, request, manager, product, rack } = await warehouse();
  const [createSlot, editSlot] = rack.map(slot => slot.maViTriCode);
  const create = await parallel(i => statusOf(request("POST", "hang-hoa", manager, product("create" + i, createSlot))));
  assertSingleSuccess(create, 201);

  const items = await parallel(i => api("POST", "hang-hoa", manager, product("edit" + i), 201));
  const edit = await parallel(i => statusOf(request("PUT", "hang-hoa/" + items[i].maHH, manager,
    product("edit" + i, editSlot))));
  assertSingleSuccess(edit, 200);
  const all = await api("GET", "hang-hoa", manager);
  for (const slot of [createSlot, editSlot]) {
    assert.equal(all.filter(p => p.viTriKe === slot).length, 1);
  }
});

test("a stocked product can only move once from the same source", async () => {
  const { api, request, manager, credentials, login, product, rack } = await warehouse();
  const employee = credentials("stock");
  await api("POST", "tai-khoan/nhan-vien", manager, employee, 201);
  const staff = await login(employee.tenDangNhap, employee.matKhau);
  const source = rack[0].maViTriCode;
  const { maHH } = await api("POST", "hang-hoa", manager, product("move", source), 201);
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const { maPN } = await api("POST", "phieu-nhap", staff, {
    loai: "Chuyển kho", khoDoiUng: "Kho thử", ngayNhap: date,
    chiTiet: [{ maHH, maLo: "lot", soLuongNhap: 12, donGiaNhap: 10, tinhTrang: "Đạt" }]
  }, 201);
  await api("POST", "phieu-nhap/" + maPN + "/gui-duyet", staff);
  const approvals = await parallel(() => statusOf(request("PATCH", "phieu-nhap/" + maPN + "/trang-thai",
    manager, { trangThai: "Đã duyệt" })));
  assertSingleSuccess(approvals, 200);

  const moves = await parallel(i => statusOf(request("PATCH", "vi-tri-kho/hang-hoa/" + maHH, manager, {
    tuViTri: source, maViTriCode: rack[i + 1].maViTriCode
  })));
  assertSingleSuccess(moves, 200);
  const destination = rack[moves.indexOf(200) + 1].maViTriCode;
  const item = (await api("GET", "hang-hoa", manager)).find(row => row.maHH === maHH);
  const lots = (await api("GET", "vi-tri-kho/ton-lo", manager)).filter(lot => lot.maHH === maHH);
  assert.equal(item.viTriKe, destination);
  assert.equal(item.soLuongTon, 12);
  assert.deepEqual(lots.map(lot => [lot.viTri, lot.conLai]), [[destination, 12]]);
});
