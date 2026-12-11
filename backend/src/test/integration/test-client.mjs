import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function testClient() {
  const base = process.env.WMS_TEST_URL;
  const adminName = process.env.WMS_TEST_ADMIN;
  const password = process.env.WMS_TEST_PASSWORD;
  assert.ok(base && adminName && password, "Set WMS_TEST_URL, WMS_TEST_ADMIN and WMS_TEST_PASSWORD for a disposable instance.");
  const tag = randomUUID().replaceAll("-", "").slice(0, 10);
  function request(method, path, token, body) {
    const multipart = body instanceof FormData;
    return fetch(base + "/api/" + path, {
      method,
      headers: { ...(token && { Authorization: "Bearer " + token }), ...(!multipart && body && { "Content-Type": "application/json" }) },
      body: multipart ? body : JSON.stringify(body),
    });
  }
  async function api(method, path, token, body, status = 200) {
    const res = await request(method, path, token, body);
    const text = await res.text();
    assert.equal(res.status, status, method + " " + path + " returned " + res.status + (res.ok ? "" : " " + text));
    return text ? JSON.parse(text) : null;
  }
  const login = async (name, secret = password) => {
    const res = await request("POST", "auth/login", null, { tenDangNhap: name, matKhau: secret });
    assert.equal(res.status, 200, "Login failed for " + name);
    const token = res.headers.get("set-cookie")?.match(/accessToken=([^;]+)/)?.[1];
    assert.ok(token, "Login must set an accessToken cookie");
    return token;
  };
  const admin = await login(adminName);
  const credentials = (role) => ({
    tenDangNhap: role + tag,
    hoTen: role,
    matKhau: "Local-test-" + tag,
    email: role + "-" + tag + "@example.test",
    soDienThoai: "09" + Date.now().toString().slice(-8),
  });
  const managerAccount = credentials("manager");
  await api("POST", "tai-khoan/quan-ly", admin, managerAccount, 201);
  const manager = await login(managerAccount.tenDangNhap, managerAccount.matKhau);
  return { api, request, login, admin, manager, credentials, tag };
}
