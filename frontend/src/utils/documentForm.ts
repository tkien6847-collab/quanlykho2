import type { Row, NewCustomer, ScannedFields } from "../components/document-form/types";

export const emptyNewCustomer: NewCustomer = { hoTen: "", soDienThoai: "", email: "", diaChi: "" };

export const inboundKinds = ["Nhà cung cấp", "Khách trả", "Chuyển kho"];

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

// Chuẩn hóa ngày từ QR về định dạng của input date và DTO backend.
function scanDate(value: string, label: string): string {
  if (!value) return "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(value);
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
  const normalized = iso ? `${iso[1]}-${iso[2]}-${iso[3]}`
    : local ? `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}` : "";
  const parsed = new Date(`${normalized}T00:00:00Z`);
  if (!normalized || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== normalized) {
    throw new Error(`${label} trong mã quét phải là ngày hợp lệ dạng YYYY-MM-DD hoặc DD/MM/YYYY.`);
  }
  return normalized;
}

// Nhận mã hàng thuần hoặc JSON với các tên trường tương đương; kiểm tra dữ liệu trước khi điền.
export function parseScannedFields(raw: string, ignoreDates = false): ScannedFields {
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
    scanValue(data, "maSku", "sku", "barcode", "maHH", "maHang", "productCode", "code") ||
    (Object.keys(data).length ? "" : value);
  if (!code) throw new Error("QR thiếu mã SKU hoặc mã hàng.");
  const quantity = scanValue(data, "soLuongNhap", "soLuongXuat", "soLuong", "quantity", "qty");
  const price = scanValue(data, "donGiaNhap", "donGiaXuat", "donGia", "unitPrice", "price");
  const manufactured = ignoreDates ? "" : scanDate(
    scanValue(data, "ngaySanXuat", "ngaySX", "nsx", "NSX", "manufacturingDate", "productionDate"),
    "Ngày sản xuất",
  );
  const expiry = ignoreDates ? "" : scanDate(
    scanValue(data, "hanSuDung", "hsd", "HSD", "expiry", "expiryDate", "expirationDate"),
    "Hạn sử dụng",
  );
  if (quantity && (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0)) {
    throw new Error("Số lượng trong mã quét phải là số nguyên dương.");
  }
  if (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
    throw new Error("Đơn giá trong mã quét không hợp lệ.");
  }
  return {
    code,
    supplierSku: scanValue(data, "maSku", "sku", "barcode"),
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
