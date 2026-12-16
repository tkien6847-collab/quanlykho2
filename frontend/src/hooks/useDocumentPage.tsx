/**
 * Hook quản lý phiếu nhập/xuất: tải danh sách/chi tiết, lọc phiếu, lưu, gửi duyệt, duyệt và hủy.
 * Cung cấp state/handler cho pages/DocumentPage.tsx và components/documents/.
 * Dùng đuôi .tsx vì có JSX bảng dòng hàng được dùng khi xem chi tiết và in chứng từ.
 */
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import type { CategoryOption, InventoryDocument, Product, StockLot } from "../types";
import type { Catalog, DetailLine } from "../components/document-form/types";

export type PickRow = {
  id: number;
  maHH: string;
  maLo: string;
  tinhTrang: string;
  ngaySanXuat?: string;
  hanSuDung?: string;
  viTri: string;
  khuVuc: string;
  maKe: string;
  tang: number;
  viTriO: number;
  canLay: number;
  thucLay: number | null;
};

export type Detail = {
  phieuNhap?: InventoryDocument;
  phieuXuat?: InventoryDocument;
  chiTiet: DetailLine[];
  catHang?: StockLot[];
  pickList?: PickRow[];
};

export const idOf = (d: InventoryDocument) => (d.maPN ?? d.maPX)!;

export const money = (n: number) => n.toLocaleString("vi-VN");

export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Không thể xử lý chứng từ kho.";

// Giữ state và các lời gọi API ở một nơi; các component con chỉ hiển thị và gọi lại handler.
export default function useDocumentPage({
  kind,
  approval = false,
  employeeId,
}: {
  kind: "inbound" | "outbound";
  approval?: boolean;
  employeeId?: number;
}) {
  const inbound = kind === "inbound";

  const suffix = inbound ? "nhap" : "xuat";

  const endpoint = "/api/phieu-" + suffix;

  const title = inbound ? "Phiếu nhập kho" : "Phiếu xuất kho";
  const [docs, setDocs] = useState<InventoryDocument[]>([]);
  const [catalog, setCatalog] = useState<Catalog>({
    products: [],
    suppliers: [],
    customers: [],
    categories: [],
  });
  const [detail, setDetail] = useState<Detail | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [counts, setCounts] = useState<Record<number, string>>({});
  const [reason, setReason] = useState("");
  const [reviewFilter, setReviewFilter] = useState<"pending" | "approved" | "cancelled">("pending");
  const [employeeFilter, setEmployeeFilter] = useState<
    "all" | "pending" | "approved" | "cancelled"
  >("all");
  const [stockProducts, setStockProducts] = useState<Product[] | null>(null);
  const [stockLots, setStockLots] = useState<StockLot[]>([]);
  const [printMode, setPrintMode] = useState<"phiếu" | "tem" | null>(null);

  const doc = detail?.phieuNhap ?? detail?.phieuXuat;

  // Quyền thao tác trên giao diện phụ thuộc người lập và trạng thái phiếu; backend kiểm tra lại.
  const owned = doc && employeeId === doc.maNV && !approval;

  const canEdit = owned && ["Tạm", "Đang lấy hàng", "Trả lại"].includes(doc.trangThai);

  const canCount = canEdit && !inbound && !!detail?.pickList?.length;

  const actionable = approval && doc?.trangThai === "Chờ duyệt";

  // Tải song song phiếu và danh mục; chỉ lấy vị trí tồn lô khi màn hình xuất hàng cần dùng.
  const reload = useCallback(async () => {
    const [list, products, suppliers, customers, categories, lots] = await Promise.all([
      apiRequest<InventoryDocument[]>(endpoint),
      apiRequest<Catalog["products"]>("/api/hang-hoa"),
      apiRequest<Catalog["suppliers"]>("/api/nha-cung-cap"),
      apiRequest<Catalog["customers"]>("/api/khach-hang/lua-chon"),
      inbound && !approval
        ? apiRequest<CategoryOption[]>("/api/danh-muc/lua-chon")
        : Promise.resolve([]),
      !inbound && !approval
        ? apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo")
        : Promise.resolve([]),
    ]);
    setDocs(list.sort((a, b) => idOf(b) - idOf(a)));
    setCatalog({ products, suppliers, customers, categories });
    setStockLots(lots);
  }, [endpoint, inbound, approval]);

  const addCustomerToCatalog = (customer: Catalog["customers"][number]) => {
    setCatalog((current) => ({
      ...current,
      customers: [...current.customers.filter((item) => item.maKH !== customer.maKH), customer],
    }));
  };

  useEffect(() => {
    void reload().catch((e) => setError(message(e)));
  }, [reload]);

  useEffect(() => {
    if (!printMode) return;
    const finished = () => setPrintMode(null);
    window.addEventListener("afterprint", finished);
    window.print();
    return () => window.removeEventListener("afterprint", finished);
  }, [printMode]);

  // Khi mở phiếu, lấy lại chi tiết và tồn hiện tại phục vụ duyệt, đồng thời khởi tạo số thực lấy.
  async function display(id: number) {
    const [next, currentProducts] = await Promise.all([
      apiRequest<Detail>(`/api/chi-tiet-phieu-${suffix}/${id}`),
      approval ? apiRequest<Product[]>("/api/hang-hoa") : Promise.resolve(null),
    ]);
    setDetail(next);
    setStockProducts(currentProducts);
    setEditing(false);
    setReason("");
    setCounts(
      Object.fromEntries(
        (next.pickList ?? []).map((p) => [
          p.id,
          p.thucLay == null ? String(p.canLay) : String(p.thucLay),
        ]),
      ),
    );
  }

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  // Dùng chung cho lưu/gửi duyệt/duyệt/hủy: sau thành công tải lại danh sách và chi tiết phiếu.
  async function mutate(url: string, method: string, body: object | undefined, success: string) {
    await run(async () => {
      const saved = await apiRequest<InventoryDocument>(url, {
        method,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (approval) setReviewFilter(saved.trangThai === "Đã duyệt" ? "approved" : "cancelled");
      else if (employeeId !== undefined && saved.trangThai === "Chờ duyệt")
        setEmployeeFilter("pending");
      setEditing(false);
      setDetail(null);
      setNotice(success);
      await Promise.all([reload(), display(idOf(saved))]);
    });
  }

  const product = (id: string) =>
    catalog.products.find((p) => p.maHH === id)?.tenHH ?? "Hàng #" + id;

  const partner = (d: InventoryDocument) => {
    if (d.maNCC)
      return catalog.suppliers.find((s) => s.maNCC === d.maNCC)?.tenNCC ?? "NCC #" + d.maNCC;
    if (d.maKH)
      return catalog.customers.find((c) => c.maKH === d.maKH)?.hoTen ?? "Khách #" + d.maKH;
    return d.khoDoiUng || "—";
  };

  const lineTable = detail && (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Hàng hóa</th>
            {inbound && (
              <>
                <th>Lô</th>
                <th>Ngày sản xuất</th>
                <th>HSD</th>
                <th>Tình trạng</th>
              </>
            )}
            <th>{inbound ? "Thực nhận" : "Yêu cầu"}</th>
            <th>Đơn giá (đ)</th>
          </tr>
        </thead>
        <tbody>
          {detail.chiTiet.map((l, i) => (
            <tr key={i}>
              <td>
                {product(l.id.maHH)} · #{l.id.maHH}
              </td>
              {inbound && (
                <>
                  <td>{l.maLo || "—"}</td>
                  <td>{l.ngaySanXuat || "—"}</td>
                  <td>{l.hanSuDung || "—"}</td>
                  <td>{l.tinhTrang || "—"}</td>
                </>
              )}
              <td>{l.soLuongNhap ?? l.soLuongXuat}</td>
              <td>{money(l.donGiaNhap ?? l.donGiaXuat ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const picks = detail?.pickList ?? [];

  const visibleDocs = docs.filter((item) =>
    approval
      ? reviewFilter === "pending"
        ? item.trangThai === "Chờ duyệt"
        : reviewFilter === "approved"
          ? item.trangThai === "Đã duyệt"
          : item.trangThai === "Đã hủy" || item.trangThai === "Trả lại"
      : item.maNV === employeeId &&
        (employeeFilter === "all" ||
          item.trangThai ===
            (employeeFilter === "pending"
              ? "Chờ duyệt"
              : employeeFilter === "approved"
                ? "Đã duyệt"
                : "Đã hủy")),
  );

  const today = new Date().toLocaleDateString("sv-SE");

  // FEFO trước, FIFO sau: chỉ gợi ý lô còn hàng, đạt chất lượng và chưa hết hạn.
  const priorityLots = stockLots
    .filter(
      (lot) =>
        lot.conLai > 0 && lot.tinhTrang === "Đạt" && (!lot.hanSuDung || lot.hanSuDung >= today),
    )
    .sort(
      (first, second) =>
        (first.hanSuDung ?? "9999-12-31").localeCompare(second.hanSuDung ?? "9999-12-31") ||
        (first.ngayNhap ?? "").localeCompare(second.ngayNhap ?? "") ||
        first.id - second.id,
    );

  const requested = new Map<string, number>();

  detail?.chiTiet.forEach((line) => {
    const id = line.id.maHH;
    requested.set(id, (requested.get(id) ?? 0) + (line.soLuongNhap ?? line.soLuongXuat ?? 0));
  });
  return {
    approval,
    employeeId,
    inbound,
    endpoint,
    title,
    catalog,
    detail,
    setDetail,
    editing,
    setEditing,
    busy,
    error,
    setError,
    notice,
    setNotice,
    counts,
    setCounts,
    reason,
    setReason,
    reviewFilter,
    setReviewFilter,
    employeeFilter,
    setEmployeeFilter,
    stockProducts,
    printMode,
    setPrintMode,
    doc,
    owned,
    canEdit,
    canCount,
    actionable,
    reload,
    addCustomerToCatalog,
    display,
    run,
    mutate,
    product,
    partner,
    lineTable,
    picks,
    visibleDocs,
    priorityLots,
    requested,
  };
}
export type DocumentPageState = ReturnType<typeof useDocumentPage>;
