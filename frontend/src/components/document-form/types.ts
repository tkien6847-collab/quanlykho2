import type {
  CategoryOption,
  Customer,
  InventoryDocument,
  Product,
  StockLot,
  StorageSlot,
  Supplier,
} from "../../types";

export type Catalog = {
  products: Product[];
  suppliers: Supplier[];
  customers: Pick<Customer, "maKH" | "hoTen" | "soDienThoai">[];
  categories: CategoryOption[];
};

export type DetailLine = {
  id: { maHH: string };
  maLo?: string;
  tinhTrang?: string;
  ngaySanXuat?: string;
  hanSuDung?: string;
  soLuongNhap?: number;
  soLuongXuat?: number;
  donGiaNhap?: number;
  donGiaXuat?: number;
  phanBoViTri?: { maViTriCode: string; soLuong: number }[];
};

// Input giữ giá trị dạng chuỗi để hỗ trợ ô trống; buildRequest chuyển sang số khi gửi API.
export type Row = {
  product: string;
  supplierSku?: string;
  productName: string;
  unit: string;
  categoryId: string;
  qty: string;
  price: string;
  lot: string;
  manufactured: string;
  expiry: string;
  condition: string;
  allocations: Record<string, string>;
};

export type FormStep = "details" | "locations" | "review";

export type SlotOption = {
  slot: StorageSlot;
  occupied: StockLot[];
  available: number;
  maxForRow: number;
  sameCategory: boolean;
  sameProduct: boolean;
  sameRack: boolean;
  compatible: boolean;
};

export type ScannedFields = {
  code: string;
  supplierSku: string;
  customer: string;
  quantity: string;
  price: string;
  manufactured: string;
  expiry: string;
  unit: string;
  productName: string;
  category: string;
};

export type PendingScan = { scanned: ScannedFields; warnings: string[] };

export type NewCustomer = Pick<Customer, "hoTen" | "soDienThoai" | "email" | "diaChi">;

export type DocumentFormProps = {
  inbound: boolean;
  catalog: Catalog;
  doc?: InventoryDocument;
  lines?: DetailLine[];
  initialLine?: DetailLine;
  busy: boolean;
  error?: string;
  creatorName?: string;
  save: (body: object) => void;
  close: () => void;
  onCustomerCreated: (customer: Pick<Customer, "maKH" | "hoTen" | "soDienThoai">) => void;
};
