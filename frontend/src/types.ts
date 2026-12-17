// Các kiểu dữ liệu dùng chung giữa các màn hình; tên trường phản ánh JSON từ API.
export type Role = "admin" | "manager" | "employee";

export interface AuthUser {
  tenDangNhap: string;
  maVaiTro: number;
  tenVaiTro: string;
  maNV: number;
  canDoiMatKhau: boolean;
}

export interface LoginResponse extends AuthUser {}

export type PageId =
  | "dashboard"
  | "profile"
  | "accounts"
  | "audit-logs"
  | "categories"
  | "inventory"
  | "partners"
  | "reports"
  | "inbound"
  | "outbound"
  | "approve-inbound"
  | "approve-outbound"
  | "manage-inout"
  | "storage";

export interface NavigationItem {
  id: PageId;
  label: string;
  icon: string;
  group: string;
}

// Dữ liệu danh sách tài khoản đã ghép họ tên, liên lạc và vai trò; không chứa mật khẩu.
export interface Account {
  maTK: number;
  tenDangNhap: string;
  trangThai: string;
  maVaiTro: number;
  maNV: number;
  hoTen: string;
  tenVaiTro: string;
  superAdmin: boolean;
  email: string | null;
  soDienThoai: string | null;
}

export interface AuditLog {
  id: number;
  nguoiThucHien: string;
  taiKhoanId: number | null;
  phanHe: string;
  hanhDong: string;
  banGhiTacDong: string;
  chiTiet: string;
  duLieuCu: string | null;
  duLieuMoi: string | null;
  thoiGian: string;
}

export interface AuditLogPage {
  content: AuditLog[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PersonalProfile {
  hoTen: string;
  gioiTinh: string | null;
  ngaySinh: string | null;
  soDienThoai: string | null;
  email: string | null;
  diaChi: string | null;
}

export interface Product {
  maHH?: string;
  tenHH: string;
  donViTinh: string;
  donGia: number;
  soLuongTon: number;
  viTriKe?: string;
  hinhAnh?: string;
  trangThai: string;
  tenDM: string;
  maDM?: number;
}

export interface ProductSupplier {
  maNCC: number;
  maNccCode: string | null;
  tenNCC: string;
}

export interface Category {
  maDM: number;
  tenDM: string;
  moTa: string | null;
  soMatHang: number;
  trangThai: ActivityStatus;
}

export type CategoryOption = Pick<Category, "maDM" | "tenDM">;

export type ActivityStatus = string;

export interface Supplier {
  maNCC: number;
  maNccCode?: string;
  tenNCC: string;
  soDienThoai: string;
  email: string;
  diaChi: string;
  trangThai: ActivityStatus;
  soMatHangCungCap?: number;
}

export interface Customer {
  maKH: number;
  hoTen: string;
  soDienThoai: string;
  email: string;
  diaChi: string;
  trangThai: ActivityStatus;
}

export interface Employee {
  maNV: number;
  hoTen: string;
  gioiTinh: string | null;
  ngaySinh: string | null;
  soDienThoai: string | null;
  email: string | null;
  diaChi: string | null;
  chucVu: string;
  tenDangNhap: string | null;
  trangThai: ActivityStatus | null;
}

// Kiểu chung cho phiếu nhập/xuất; maPN hoặc maPX được dùng tùy loại phiếu.
export interface InventoryDocument {
  tenNguoiLap?: string | null;
  soNguoiLap?: number | null;
  maPhieu?: string;
  loai?: string;
  lyDoTra?: string;
  khoDoiUng?: string;
  nguoiDuyet?: string;
  lucDuyet?: string;
  nguoiNhanHang?: string;
  diaChiGiao?: string;
  maPN?: number;
  maPX?: number;
  ngayNhap?: string;
  ngayXuat?: string;
  tongTien: number;
  ghiChu?: string;
  maNV: number;
  maNCC?: number;
  maKH?: number;
  trangThai: string;
}

// Tồn theo lô: NSX/HSD nằm ở lô; một mã hàng có thể có nhiều lô và vị trí cất.
export interface StockLot {
  id: number;
  maHH: string;
  maLo: string;
  viTri: string | null;
  viTriNhap: string | null;
  soLuongNhap: number;
  conLai: number;
  tinhTrang: string;
  ngaySanXuat?: string | null;
  hanSuDung: string | null;
  ngayNhap?: string | null;
}

export interface WarehouseReport {
  ngay: string;
  thang: string;
  soLuongNhapTrongNgay: number;
  soLuongXuatTrongNgay: number;
  soLuongNhapTrongThang: number;
  soLuongXuatTrongThang: number;
  soPhieuChoDuyet: number;
}

export interface ReportFilterResult {
  tuNgay: string;
  denNgay: string;
  soLuongNhap: number;
  soLuongXuat: number;
  soPhieuNhap: number;
  soPhieuXuat: number;
  theoDanhMuc: { maDM: number; tenDM: string; soLuongNhap: number; soLuongXuat: number }[];
}

export interface ReportChart {
  cheDo: string;
  moc: {
    ngay: string;
    nhan: string;
    soLuongNhap: number;
    soLuongXuat: number;
    tonKhoLuyKe: number | null;
  }[];
}

export interface TopOutboundReport {
  tuNgay: string;
  denNgay: string;
  sanPham: { maHH: string; tenHH: string; soLuongXuat: number }[];
}

export interface InventoryValueReport {
  tongGiaTri: number;
  soLuongChuaCoGiaVon: number;
  theoDanhMuc: { maDM: number; tenDM: string; giaTri: number }[];
}

export interface StorageSlot {
  maViTri: number;
  maViTriCode: string;
  khuVuc: string;
  maKe: string;
  tang: number;
  viTriO: number;
  sucChua: number;
  danhMucChoPhep?: number[];
}

export interface StorageRack {
  maKe: string;
  soTang: number;
  soOViTang: number;
  sucChuaMoiO: number;
  danhMucChoPhep: number[];
}
