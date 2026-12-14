import type { Row, NewCustomer, ScannedFields } from "../components/document-form/types";

export const emptyNewCustomer: NewCustomer = { hoTen: "", soDienThoai: "", email: "", diaChi: "" };

export const inboundKinds = ["Nhà cung cấp", "Khách trả"];

export const outboundKinds = ["Xuất bán", "Trả nhà cung cấp", "Chuyển kho", "Xuất hủy"];

export const emptyRow = (inbound: boolean): Row => ({
  product: "",
  productName: "",
  unit: "",
  categoryId: "",
  qty: "1",
  price: "0",
  lot: inbound ? "LO-01" : "",
  manufactured: "",
  expiry: "",
  condition: "Đạt",
  allocations: {},
});

export const highestLotNumber = (rows: Row[]) =>
  rows.reduce((max, row) => {
    const match = /^LO-(\d+)$/i.exec(row.lot.trim());
    return Math.max(max, match ? Number(match[1]) : 0);
  }, 0);

const scanValue = (data: Record<string, unknown>, ...keys: string[]) => {
  const value = keys.map((key) => data[key]).find((item) => item !== undefined && item !== null);
  return value == null ? "" : String(value).trim();
};

// Nhận mã hàng thuần hoặc JSON với các tên trường tương đương; kiểm tra dữ liệu trước khi điền.
export function parseScannedFields(raw: string): ScannedFields {
  const value = raw.trim();
  if (!value) throw new Error("Mã quét đang trống.");
  let data: Record<string, unknown> = {};
  if (value.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new Error("Nội dung QR không đúng định dạng JSON.");
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("QR cần chứa một đối tượng JSON cho một mặt hàng/lô.");
    }
    data = parsed as Record<string, unknown>;
  }
  const code =
    scanValue(data, "maHH", "maHang", "productCode", "code") ||
    (Object.keys(data).length ? "" : value);
  if (!code) throw new Error("QR thiếu mã hàng (maHH).");
  const quantity = scanValue(data, "soLuongNhap", "soLuongXuat", "soLuong", "quantity", "qty");
  const price = scanValue(data, "donGiaNhap", "donGiaXuat", "donGia", "unitPrice", "price");
  const manufactured = scanValue(data, "ngaySanXuat", "manufacturingDate", "productionDate").slice(
    0,
    10,
  );
  const expiry = scanValue(data, "hanSuDung", "expiry", "expirationDate").slice(0, 10);
  if (quantity && (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0)) {
    throw new Error("Số lượng trong mã quét phải là số nguyên dương.");
  }
  if (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
    throw new Error("Đơn giá trong mã quét không hợp lệ.");
  }
  if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
    throw new Error("Hạn sử dụng trong mã quét phải theo dạng YYYY-MM-DD.");
  }
  if (manufactured && !/^\d{4}-\d{2}-\d{2}$/.test(manufactured)) {
    throw new Error("Ngày sản xuất trong mã quét phải theo dạng YYYY-MM-DD.");
  }
  return {
    code,
    customer: scanValue(data, "maKH", "khachHang", "customer"),
    quantity,
    price,
    manufactured,
    expiry,
    unit: scanValue(data, "donViTinh", "unit"),
    productName: scanValue(data, "tenHH", "tenHang", "productName"),
    category: scanValue(data, "maDM", "tenDM", "danhMuc", "category"),
  };
}
