/**
 * Màn hình đối tác: chuyển giữa danh sách nhà cung cấp và khách hàng.
 * Cấu hình endpoint/cột/trường nhập cho components/DirectoryList.tsx tải, tạo và đổi trạng thái.
 */
import { useState } from "react";
import DirectoryList, { type DirectoryConfig } from "../components/DirectoryList";
import type { Customer, Supplier } from "../types";

const suppliersDirectory: DirectoryConfig<Supplier> = {
  noun: "nhà cung cấp",
  endpoint: "/api/nha-cung-cap",
  getId: (supplier) => supplier.maNCC,
  getName: (supplier) => supplier.tenNCC,
  getStatus: (supplier) => supplier.trangThai,
  fields: [
    { name: "tenNCC", label: "Tên nhà cung cấp", type: "text", maxLength: 100, required: true },
    { name: "soDienThoai", label: "Số điện thoại", type: "tel", maxLength: 20, required: true },
    { name: "email", label: "Email", type: "email", maxLength: 100, required: true },
    { name: "diaChi", label: "Địa chỉ", type: "text", maxLength: 200, required: true },
  ],
  columns: [
    { key: "tenNCC", label: "Tên nhà cung cấp" },
    { key: "soDienThoai", label: "Điện thoại" },
    { key: "email", label: "Email" },
    { key: "diaChi", label: "Địa chỉ" },
  ],
};

const customersDirectory: DirectoryConfig<Customer> = {
  noun: "khách hàng",
  endpoint: "/api/khach-hang",
  getId: (customer) => customer.maKH,
  getName: (customer) => customer.hoTen,
  getStatus: (customer) => customer.trangThai,
  fields: [
    { name: "hoTen", label: "Họ tên khách hàng", type: "text", maxLength: 30, required: true },
    { name: "soDienThoai", label: "Số điện thoại", type: "tel", maxLength: 20, required: true },
    { name: "email", label: "Email", type: "email", maxLength: 100, required: true },
    { name: "diaChi", label: "Địa chỉ", type: "text", maxLength: 200, required: true },
  ],
  columns: [
    { key: "hoTen", label: "Họ tên" },
    { key: "soDienThoai", label: "Điện thoại" },
    { key: "email", label: "Email" },
    { key: "diaChi", label: "Địa chỉ" },
  ],
};

export default function PartnersPage() {
  const [selected, setSelected] = useState<"suppliers" | "customers">("suppliers");
  return (
    <section className="workspace-page">
      <div className="tabs" role="tablist" aria-label="Loại đối tác">
        <button
          role="tab"
          aria-selected={selected === "suppliers"}
          className={selected === "suppliers" ? "tab-active" : ""}
          onClick={() => setSelected("suppliers")}
        >
          Nhà cung cấp
        </button>
        <button
          role="tab"
          aria-selected={selected === "customers"}
          className={selected === "customers" ? "tab-active" : ""}
          onClick={() => setSelected("customers")}
        >
          Khách hàng
        </button>
      </div>
      {selected === "suppliers" ? (
        <DirectoryList key="suppliers" config={suppliersDirectory} />
      ) : (
        <DirectoryList key="customers" config={customersDirectory} />
      )}
    </section>
  );
}
