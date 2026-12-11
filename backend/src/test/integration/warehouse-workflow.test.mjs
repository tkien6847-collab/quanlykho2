// Run against a disposable, running MySQL-backed instance. Creates its own fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";

test("GRN, correction, putaway, pick list, concurrent posting and NXT", async () => {
  const base = process.env.WMS_TEST_URL;
  assert.ok(base && process.env.WMS_TEST_ADMIN && process.env.WMS_TEST_PASSWORD,
    "Set WMS_TEST_URL, WMS_TEST_ADMIN and WMS_TEST_PASSWORD for a disposable test instance.");
  const tag = Date.now().toString(36);
  const password = "Wms-test-" + tag;
  const date = new Date().toISOString().slice(0,10);
  async function api(method, path, body, token, expected) {
    const response = await fetch(base + "/api/" + path, {
      method, headers: { "Content-Type":"application/json", ...(token && {Authorization:"Bearer "+token}) },
      body:body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const value = text ? JSON.parse(text) : null;
    if (expected) assert.equal(response.status, expected, method+" "+path+" "+text);
    else assert.ok(response.ok, method+" "+path+" "+response.status+" "+text);
    return value;
  }
  async function login(name, secret = password) {
    const response = await fetch(base + "/api/auth/login", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({tenDangNhap:name,matKhau:secret}),
    });
    assert.equal(response.status, 200, "Login failed for " + name);
    const token = response.headers.get("set-cookie")?.match(/accessToken=([^;]+)/)?.[1];
    assert.ok(token, "Login must set an accessToken cookie");
    return token;
  }
  const admin = await login(process.env.WMS_TEST_ADMIN,process.env.WMS_TEST_PASSWORD);
  const account = (role) => ({tenDangNhap:role+tag,hoTen:role,matKhau:password});
  await api("POST","tai-khoan/quan-ly",account("manager"),admin);
  const manager = await login("manager"+tag);
  await api("POST","tai-khoan/nhan-vien",account("staff"),manager);
  const staff = await login("staff"+tag);
  const accountantAccount = await api("POST","tai-khoan/nhan-vien",account("acc"),manager);
  const roles = await api("GET","tai-khoan/vai-tro",undefined,admin);
  await api("PATCH","tai-khoan/"+accountantAccount.maTK+"/vai-tro",{maVaiTro:roles.find(r => r.tenVaiTro === "Kế toán kho").maVaiTro},admin);
  const accountant = await login("acc"+tag);
  const category = await api("POST","danh-muc",{tenDM:"Danh mục "+tag},manager);
  const rack = await api("POST","vi-tri-kho/day-ke",{maKe:tag},manager);
  const product = await api("POST","hang-hoa",{maHH:"Kho-"+tag,tenHH:"Hàng "+tag,donViTinh:"Hộp",donGia:100,tenDM:category.tenDM,viTriKe:rack[0].maViTriCode},staff);
  const partner = {soDienThoai:"09"+Date.now().toString().slice(-8),email:tag+"@example.test",diaChi:"Kho thử"};
  const {maNCC} = await api("POST","nha-cung-cap",{...partner,tenNCC:"NCC "+tag},manager);
  const {maKH} = await api("POST","khach-hang",{...partner,hoTen:"Khách "+tag},manager);
  const maHH = product.maHH;
  const stock = async () => (await api("GET","hang-hoa",undefined,staff)).find(p => p.maHH === maHH).soLuongTon;
  const report = () => api("GET",`thong-ke/bao-cao?tuNgay=${date}&denNgay=${date}&maDM=${category.maDM}`,undefined,accountant);
  const decision = (path, id, status, token = accountant, expected, lyDo) =>
    api("PATCH",path+"/"+id+"/trang-thai",{trangThai:status,lyDo},token,expected);
  const post = (path, body) => api("POST",path,body,staff);
  const line = (maLo, soLuongNhap, hanSuDung, tinhTrang = "Đạt") => ({maHH,maLo,soLuongNhap,donGiaNhap:100,hanSuDung,tinhTrang});
  const placedLine = (maLo, soLuongNhap, hanSuDung, allocations, tinhTrang = "Đạt") => ({
    ...line(maLo,soLuongNhap,hanSuDung,tinhTrang),
    phanBoViTri:allocations.map(([maViTriCode,soLuong]) => ({maViTriCode,soLuong})),
  });
  const arbitraryCode = `Mã hàng / ${tag} !`;
  await post("phieu-nhap",{loai:"Nhà cung cấp",maNCC,ngayNhap:date,chiTiet:[{
    maHH:arbitraryCode,tenHH:"Hàng mới "+tag,donViTinh:"Bộ",maDM:category.maDM,
    maLo:"new-item",soLuongNhap:1,donGiaNhap:150,tinhTrang:"Đạt",
  }]});
  const createdItem = (await api("GET","hang-hoa",undefined,staff)).find(item => item.maHH === arbitraryCode);
  assert.equal(createdItem.tenHH,"Hàng mới "+tag);
  assert.equal(createdItem.maDM,category.maDM);
  const rollbackCode = "Mã rollback / "+tag;
  await api("POST","phieu-nhap",{loai:"Nhà cung cấp",maNCC,ngayNhap:date,chiTiet:[{
    maHH:rollbackCode,tenHH:"Hàng rollback "+tag,donViTinh:"Bộ",maDM:category.maDM,
    soLuongNhap:1,donGiaNhap:150,tinhTrang:"Đạt",
  }]},staff,400);
  assert.equal((await api("GET","hang-hoa",undefined,staff)).some(item => item.maHH === rollbackCode),false);
  const cancelledReceipt = await post("phieu-nhap",{loai:"Nhà cung cấp",maNCC,ngayNhap:date,chiTiet:[line("cancelled",3,null)]});
  await post("phieu-nhap/"+cancelledReceipt.maPN+"/gui-duyet");
  await decision("phieu-nhap",cancelledReceipt.maPN,"Đã hủy",accountant,200);
  const returnedReceipt = await api("GET","chi-tiet-phieu-nhap/"+cancelledReceipt.maPN,undefined,staff);
  assert.equal(returnedReceipt.phieuNhap.trangThai,"Đã hủy");
  assert.equal(returnedReceipt.phieuNhap.lyDoTra,null);
  assert.equal(await stock(),0);
  await api("PUT","phieu-nhap/"+cancelledReceipt.maPN,{loai:"Nhà cung cấp",maNCC,ngayNhap:date,chiTiet:[line("cancelled",3,null)]},staff,400);
  const receipt = {loai:"Nhà cung cấp",maNCC,ngayNhap:date,chiTiet:[
    placedLine("late",10,"2099-06-01",[[rack[0].maViTriCode,6],[rack[2].maViTriCode,4]]),
    placedLine("soon",6,"2099-01-01",[[rack[0].maViTriCode,6]]),
    placedLine("blocked",8,null,[[rack[1].maViTriCode,8]],"Hư hỏng"),
    placedLine("expired",2,"2000-01-01",[[rack[0].maViTriCode,2]]),
  ]};
  const {maPN, trangThai} = await post("phieu-nhap",receipt);
  assert.equal(trangThai,"Tạm");
  assert.equal(await stock(),0);
  await decision("phieu-nhap",maPN,"Đã duyệt",accountant,400);
  await post("phieu-nhap/"+maPN+"/gui-duyet");
  await decision("phieu-nhap",maPN,"Đã duyệt",staff,403);
  assert.equal((await report()).soLuongNhap,0);
  await decision("phieu-nhap",maPN,"Trả lại",accountant,200,"Kiểm đếm lại");
  await api("PUT","phieu-nhap/"+maPN,receipt,staff);
  await post("phieu-nhap/"+maPN+"/gui-duyet");
  await decision("phieu-nhap",maPN,"Đã duyệt");
  await decision("phieu-nhap",maPN,"Đã duyệt",accountant,400);
  assert.equal(await stock(),26);
  const received = await api("GET","chi-tiet-phieu-nhap/"+maPN,undefined,accountant);
  assert.equal(received.catHang.reduce((v,l) => v+l.soLuongNhap,0),26);
  const lateLots = received.catHang.filter(l => l.maLo === "late");
  assert.equal(lateLots.reduce((v,l) => v+l.soLuongNhap,0),10);
  assert.deepEqual(new Set(lateLots.map(l => l.viTriNhap)), new Set([rack[0].maViTriCode,rack[2].maViTriCode]));
  assert.notEqual(received.catHang.find(l => l.maLo === "blocked").viTriNhap, received.catHang.find(l => l.maLo === "soon").viTriNhap);
  assert.equal((await report()).soLuongNhap,26);
  const issue = {loai:"Xuất bán",maKH,ngayXuat:date,chiTiet:[{maHH,soLuongXuat:9,donGiaXuat:200}]};
  async function pick(id) { return (await api("GET","chi-tiet-phieu-xuat/"+id,undefined,staff)).pickList; }
  async function count(id, rows, offset = 0) {
    return post("phieu-xuat/"+id+"/gui-duyet",{chiTiet:rows.map(p => ({id:p.id,thucLay:p.canLay+offset}))});
  }
  const cancelledIssue = (await post("phieu-xuat",issue)).maPX;
  await count(cancelledIssue,await pick(cancelledIssue));
  await decision("phieu-xuat",cancelledIssue,"Đã hủy",accountant,200,"Sai số lượng");
  const returnedIssue = await api("GET","chi-tiet-phieu-xuat/"+cancelledIssue,undefined,staff);
  assert.equal(returnedIssue.phieuXuat.trangThai,"Đã hủy");
  assert.equal(returnedIssue.phieuXuat.lyDoTra,"Sai số lượng");
  assert.equal(await stock(),26);
  const a = (await post("phieu-xuat",issue)).maPX;
  const b = (await post("phieu-xuat",issue)).maPX;
  const planned = await pick(a);
  assert.deepEqual(Object.fromEntries(planned.map(p => [p.maLo,p.canLay])), {soon:6,late:3});
  await count(a,planned,-1);
  await decision("phieu-xuat",a,"Đã duyệt",accountant,400);
  await decision("phieu-xuat",a,"Trả lại",accountant,200,"Thiếu hàng");
  await api("PUT","phieu-xuat/"+a,issue,staff);
  await count(a,await pick(a));
  await count(b,await pick(b));
  const concurrent = await Promise.all([a,b].map(id => fetch(base+"/api/phieu-xuat/"+id+"/trang-thai",{
    method:"PATCH", headers:{Authorization:"Bearer "+accountant,"Content-Type":"application/json"},body:JSON.stringify({trangThai:"Đã duyệt"}),
  })));
  assert.deepEqual(concurrent.map(r => r.status).sort(),[200,400]);
  assert.equal(await stock(),17);
  assert.equal((await report()).soLuongXuat,9);
  const winner = concurrent[0].ok ? a : b;
  await decision("phieu-xuat",winner,"Đã duyệt",manager,400);
  await api("POST","phieu-xuat",{...issue,chiTiet:[{maHH,soLuongXuat:8,donGiaXuat:200}]},staff,400);
  for (const [loai, source] of [["Khách trả",{maKH}],["Chuyển kho",{khoDoiUng:"Kho B"}]]) {
    const d = await post("phieu-nhap",{loai,...source,ngayNhap:date,chiTiet:[line(loai,2,null)]});
    await post("phieu-nhap/"+d.maPN+"/gui-duyet");
    await decision("phieu-nhap",d.maPN,"Đã duyệt");
  }
  for (const [loai, dest] of [["Xuất hủy",{}],["Trả nhà cung cấp",{maNCC}],["Chuyển kho",{khoDoiUng:"Kho B"}]]) {
    const d = await post("phieu-xuat",{loai,...dest,ngayXuat:date,chiTiet:[{maHH,soLuongXuat:1,donGiaXuat:100}]});
    const list = await pick(d.maPX);
    assert.equal(list[0].tinhTrang,loai === "Chuyển kho" ? "Đạt" : "Hư hỏng");
    await count(d.maPX,list);
    await decision("phieu-xuat",d.maPX,"Đã duyệt");
  }
  assert.equal(await stock(),18);
  assert.equal((await report()).soLuongXuat,12);
});
