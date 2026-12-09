import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { apiRequest } from "../services/api";
import type { CategoryOption, InventoryDocument, Product, StockLot } from "../types";
import DocumentForm, { type Catalog, type DetailLine } from "../components/DocumentForm";

type PickRow = {
  id: number; maHH: string; maLo: string; tinhTrang: string; hanSuDung?: string;
  viTri: string; khuVuc: string; maKe: string; tang: number; viTriO: number; canLay: number; thucLay: number | null;
};
type Detail = { phieuNhap?: InventoryDocument; phieuXuat?: InventoryDocument; chiTiet: DetailLine[]; catHang?: StockLot[]; pickList?: PickRow[] };
const idOf = (d: InventoryDocument) => (d.maPN ?? d.maPX)!;
const money = (n: number) => n.toLocaleString("vi-VN");
const message = (e: unknown) => e instanceof Error ? e.message : "Không thể xử lý chứng từ kho.";

export default function DocumentPage({kind, approval = false, showHeading = true, employeeId}: {
  kind: "inbound" | "outbound"; approval?: boolean; showHeading?: boolean; employeeId?: number;
}) {
  const inbound = kind === "inbound";
  const suffix = inbound ? "nhap" : "xuat";
  const endpoint = "/api/phieu-" + suffix;
  const title = inbound ? "Phiếu nhập kho" : "Phiếu xuất kho";
  const [docs,setDocs] = useState<InventoryDocument[]>([]);
  const [catalog,setCatalog] = useState<Catalog>({products:[], suppliers:[], customers:[], categories:[]});
  const [detail,setDetail] = useState<Detail | null>(null);
  const [editing,setEditing] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [counts,setCounts] = useState<Record<number,string>>({});
  const [reason,setReason] = useState("");
  const [reviewFilter,setReviewFilter] = useState<"pending" | "approved" | "cancelled">("pending");
  const [employeeFilter,setEmployeeFilter] = useState<"all" | "approved" | "cancelled">("all");
  const [stockProducts,setStockProducts] = useState<Product[] | null>(null);
  const [printMode,setPrintMode] = useState<"phiếu" | "tem" | null>(null);
  const doc = detail?.phieuNhap ?? detail?.phieuXuat;
  const owned = doc && employeeId === doc.maNV && !approval;
  const canEdit = owned && ["Tạm", "Đang lấy hàng", "Trả lại"].includes(doc.trangThai);
  const canCount = canEdit && !inbound && !!detail?.pickList?.length;
  const actionable = approval && doc?.trangThai === "Chờ duyệt";

  const reload = useCallback(async () => {
    const [list,products,suppliers,customers,categories] = await Promise.all([
      apiRequest<InventoryDocument[]>(endpoint), apiRequest<Catalog["products"]>("/api/hang-hoa"),
      apiRequest<Catalog["suppliers"]>("/api/nha-cung-cap"), apiRequest<Catalog["customers"]>("/api/khach-hang/lua-chon"),
      inbound && !approval ? apiRequest<CategoryOption[]>("/api/danh-muc/lua-chon") : Promise.resolve([]),
    ]);
    setDocs(list.sort((a,b) => idOf(b)-idOf(a)));
    setCatalog({products,suppliers,customers,categories});
  },[endpoint,inbound,approval]);
  const addCustomerToCatalog = (customer: Catalog["customers"][number]) => {
    setCatalog(current => ({
      ...current,
      customers: [...current.customers.filter(item => item.maKH !== customer.maKH), customer],
    }));
  };

  useEffect(() => { void reload().catch(e => setError(message(e))); },[reload]);
  useEffect(() => {
    if (!printMode) return;
    const finished = () => setPrintMode(null);
    window.addEventListener("afterprint", finished);
    window.print();
    return () => window.removeEventListener("afterprint", finished);
  },[printMode]);

  async function display(id: number) {
    const [next, currentProducts] = await Promise.all([
      apiRequest<Detail>(`/api/chi-tiet-phieu-${suffix}/${id}`),
      approval ? apiRequest<Product[]>("/api/hang-hoa") : Promise.resolve(null),
    ]);
    setDetail(next);
    setStockProducts(currentProducts);
    setEditing(false);
    setReason("");
    setCounts(Object.fromEntries((next.pickList ?? []).map(p => [p.id, p.thucLay == null ? "" : String(p.thucLay)])));
  }
  async function run(task: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await task(); } catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  async function mutate(url: string, method: string, body: object | undefined, success: string) {
    await run(async () => {
      const saved = await apiRequest<InventoryDocument>(url, {method, body: body ? JSON.stringify(body) : undefined});
      if (approval) setReviewFilter(saved.trangThai === "Đã duyệt" ? "approved" : "cancelled");
      setEditing(false); setDetail(null); setNotice(success);
      await Promise.all([reload(),display(idOf(saved))]);
    });
  }
  const product = (id: string) => catalog.products.find(p => p.maHH === id)?.tenHH ?? ("Hàng #" + id);
  const partner = (d: InventoryDocument) => {
    if (d.maNCC) return catalog.suppliers.find(s => s.maNCC === d.maNCC)?.tenNCC ?? ("NCC #" + d.maNCC);
    if (d.maKH) return catalog.customers.find(c => c.maKH === d.maKH)?.hoTen ?? ("Khách #" + d.maKH);
    return d.khoDoiUng || "—";
  };
  const lineTable = detail && <div className="table-wrap"><table><thead><tr><th>Hàng hóa</th>{inbound && <><th>Lô</th><th>HSD</th><th>Tình trạng</th></>}
    <th>{inbound ? "Thực nhận" : "Yêu cầu"}</th><th>Đơn giá (đ)</th></tr></thead><tbody>{detail.chiTiet.map((l,i) => <tr key={i}>
      <td>{product(l.id.maHH)} · #{l.id.maHH}</td>{inbound && <><td>{l.maLo || "—"}</td><td>{l.hanSuDung || "—"}</td><td>{l.tinhTrang || "—"}</td></>}
      <td>{l.soLuongNhap ?? l.soLuongXuat}</td><td>{money(l.donGiaNhap ?? l.donGiaXuat ?? 0)}</td></tr>)}</tbody></table></div>;
  const picks = detail?.pickList ?? [];
  const visibleDocs = docs.filter((item) => approval
    ? reviewFilter === "pending" ? item.trangThai === "Chờ duyệt"
      : reviewFilter === "approved" ? item.trangThai === "Đã duyệt"
        : item.trangThai === "Đã hủy" || item.trangThai === "Trả lại"
    : item.maNV === employeeId && (employeeFilter === "all" || item.trangThai === (employeeFilter === "approved" ? "Đã duyệt" : "Đã hủy")));
  const requested = new Map<string, number>();
  detail?.chiTiet.forEach((line) => {
    const id = line.id.maHH;
    requested.set(id, (requested.get(id) ?? 0) + (line.soLuongNhap ?? line.soLuongXuat ?? 0));
  });
  return <section className="workspace-page">
    {showHeading && <div className="page-heading"><h1>{title}</h1></div>}
    {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`} role={error ? "alert" : "status"}>{error || notice}</div>}
    <section className="panel data-panel"><div className="panel-heading"><h2>Danh sách phiếu {inbound ? "nhập" : "xuất"}</h2>
      {!approval && <div className="wms-actions"><button className="button button-secondary" disabled={busy} onClick={() => void run(async () => { await reload(); if (doc) await display(idOf(doc)); })}>Làm mới</button>
        <button className="button button-primary" disabled={busy} onClick={() => {setDetail(null);setEditing(true);setError("");setNotice("");}}>+ Lập phiếu</button></div>}</div>
      {approval && <div className="wms-review-filters" role="group" aria-label={`Lọc phiếu ${inbound ? "nhập" : "xuất"} theo trạng thái`}>
        {([ ["pending", "Chờ duyệt"], ["approved", "Đã duyệt"], ["cancelled", "Đã hủy"] ] as const).map(([value, label]) =>
          <button key={value} type="button" className={`button ${reviewFilter === value ? "button-primary" : "button-secondary"}`}
            aria-pressed={reviewFilter === value} onClick={() => { setReviewFilter(value); setDetail(null); }}>{label}</button>)}
      </div>}
      {!approval && employeeId !== undefined && <div className="wms-review-filters" role="group" aria-label={`Lọc phiếu ${inbound ? "nhập" : "xuất"} của nhân viên theo trạng thái`}>
        {([ ["approved", "Đã duyệt"], ["cancelled", "Đã hủy"] ] as const).map(([value, label]) =>
          <button key={value} type="button" className={`button ${employeeFilter === value ? "button-primary" : "button-secondary"}`}
            aria-pressed={employeeFilter === value} onClick={() => { setEmployeeFilter(employeeFilter === value ? "all" : value); setDetail(null); }}>{label}</button>)}
      </div>}
      <div className="table-wrap"><table><thead><tr><th>Mã phiếu</th><th>Ngày</th><th>Nghiệp vụ</th><th>Đối tác / kho</th><th>Tổng tiền (đ)</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>{visibleDocs.map(d => <tr key={idOf(d)}><td>#{idOf(d)}</td><td>{d.ngayNhap || d.ngayXuat}</td><td>{d.loai || (inbound ? "Nhà cung cấp" : "Xuất bán")}</td>
          <td>{partner(d)}</td><td>{money(d.tongTien)}</td><td>{d.trangThai}</td><td><button className="text-button" disabled={busy} onClick={() => void run(() => display(idOf(d)))}>Xem phiếu</button></td></tr>)}
          {!visibleDocs.length && <tr><td colSpan={7}>{approval ? "Không có phiếu ở trạng thái này." : employeeFilter === "all" ? "Không có phiếu nào." : `Không có phiếu ở trạng thái ${employeeFilter === "approved" ? "Đã duyệt" : "Đã hủy"}.`}</td></tr>}</tbody></table></div></section>
    {editing && (inbound
      ? <div className="fixed inset-0 z-[1000] grid place-items-center overflow-y-auto bg-slate-950/60 p-4"
          onMouseDown={event => { if (event.target === event.currentTarget && !busy) setEditing(false); }}>
          <div className="w-full max-w-5xl" role="dialog" aria-modal="true" aria-labelledby="document-form-title">
            <DocumentForm inbound={inbound} catalog={catalog} doc={doc} lines={detail?.chiTiet} busy={busy}
              onCustomerCreated={addCustomerToCatalog}
              close={() => setEditing(false)} save={body => void mutate(doc ? endpoint+"/"+idOf(doc) : endpoint, doc ? "PUT" : "POST", body,
                "Đã lập phiếu nhập.")}/>
          </div>
        </div>
      : <DocumentForm inbound={inbound} catalog={catalog} doc={doc} lines={detail?.chiTiet} busy={busy}
          onCustomerCreated={addCustomerToCatalog}
          close={() => setEditing(false)} save={body => void mutate(doc ? endpoint+"/"+idOf(doc) : endpoint, doc ? "PUT" : "POST", body,
            "Đã lập phiếu xuất.")}/>)}
    {!editing && doc && detail && <section className="panel data-panel">
      <div className="panel-heading"><div><h2>{title} #{idOf(doc)}</h2><p>{doc.trangThai} · Nhân viên #{doc.maNV} · {doc.ngayNhap || doc.ngayXuat}</p></div>
        <button className="text-button" disabled={busy} onClick={() => setDetail(null)}>Đóng</button></div>
      {doc.ghiChu && <p>Ghi chú · {doc.ghiChu}</p>}
      {(doc.lyDoTra || doc.trangThai === "Đã hủy") && <p><strong>Lý do {doc.trangThai === "Đã hủy" ? "hủy" : "trả phiếu"}</strong> · {doc.lyDoTra || "Không có lý do được cung cấp"}</p>}
      {doc.nguoiDuyet && <p>Người duyệt · {doc.nguoiDuyet} · {doc.lucDuyet?.replace("T"," ").slice(0,19)}</p>}
      {lineTable}
      {approval && stockProducts && <div className="wms-stock-review"><h3>Tồn kho hiện tại trên hệ thống</h3>
        <p>Số tồn được đọc từ cơ sở dữ liệu khi mở chi tiết phiếu. Hệ thống kiểm tra lại tồn kho và lô hàng khi duyệt.</p>
        <div className="table-wrap"><table><thead><tr><th>Sản phẩm</th><th>Tồn hiện tại</th><th>{inbound ? "Thực nhận" : "Yêu cầu xuất"}</th><th>Dự kiến sau duyệt</th></tr></thead>
          <tbody>{Array.from(requested, ([id, quantity]) => {
            const current = stockProducts.find((item) => item.maHH === id)?.soLuongTon ?? 0;
            const after = current + (inbound ? quantity : -quantity);
            return <tr key={id}><td>{product(id)} · #{id}</td><td>{current}</td><td>{quantity}</td>
              <td className={after < 0 ? "wms-stock-shortage" : undefined}>{after < 0 ? `Thiếu ${-after}` : after}</td></tr>;
          })}</tbody></table></div></div>}
      {!!detail.catHang?.length && <><h3>Vị trí cất hàng</h3><div className="table-wrap"><table><thead><tr><th>Hàng hóa</th><th>Lô</th><th>Tình trạng</th><th>Ô cất</th><th>Đã nhập</th></tr></thead>
        <tbody>{detail.catHang.map(l => <tr key={l.id}><td>{product(l.maHH)}</td><td>{l.maLo}</td><td>{l.tinhTrang}</td><td>{l.viTriNhap}</td><td>{l.soLuongNhap}</td></tr>)}</tbody></table></div></>}
      {picks.length > 0 && <><h3>Danh sách lấy hàng theo lộ trình</h3><div className="table-wrap"><table><thead><tr><th>Khu / kệ / tầng / ô</th><th>Hàng hóa</th><th>Lô</th><th>HSD</th><th>Tình trạng</th><th>Cần lấy</th><th>Thực lấy</th></tr></thead>
        <tbody>{picks.map(p => <tr key={p.id}><td>{p.khuVuc} / {p.maKe} / {p.tang} / {p.viTriO}</td><td>{product(p.maHH)}</td><td>{p.maLo}</td>
          <td>{p.hanSuDung || "—"}</td><td>{p.tinhTrang}</td><td>{p.canLay}</td><td>{canCount ? <input aria-label={"Số thực lấy lô "+p.maLo+" ô "+p.viTri}
            className="wms-count" type="number" min={0} step={1} disabled={busy} value={counts[p.id] ?? ""} onChange={e => setCounts({...counts,[p.id]:e.target.value})}/>
            : p.thucLay == null ? "—" : p.thucLay !== p.canLay ? p.thucLay+" (sai lệch)" : p.thucLay}</td></tr>)}</tbody></table></div></>}
      <div className="wms-actions">
        {canEdit && <button className="button button-secondary" disabled={busy} onClick={() => setEditing(true)}>{inbound ? "Sửa phiếu nhập" : "Điều chỉnh / lập lại phiếu xuất"}</button>}
        {owned && (inbound ? doc.trangThai === "Tạm" : canCount) && <button className="button button-primary"
          disabled={busy || (!inbound && picks.some(p => !/^\d+$/.test(counts[p.id] ?? "")))} onClick={() => void mutate(endpoint+"/"+idOf(doc)+"/gui-duyet","POST",
            inbound ? undefined : {chiTiet:picks.map(p => ({id:p.id,thucLay:Number(counts[p.id])}))},"Đã gửi phiếu chờ duyệt.")}>Gửi duyệt</button>}
        {actionable && <><button className="button button-primary" disabled={busy} onClick={() => void mutate(endpoint+"/"+idOf(doc)+"/trang-thai","PATCH",
          {trangThai:"Đã duyệt"},"Đã duyệt phiếu và ghi nhận tồn kho.")}>Duyệt và ghi sổ</button>
          <label className="field">Lý do từ chối (không bắt buộc)<input maxLength={200} value={reason} onChange={e => setReason(e.target.value)}/></label>
          <button className="button button-secondary" disabled={busy} onClick={() => void mutate(endpoint+"/"+idOf(doc)+"/trang-thai","PATCH",
            {trangThai:"Đã hủy", lyDo:reason.trim()},"Đã hủy phiếu. Nhân viên có thể xem lại chi tiết.")}>Từ chối / Hủy phiếu</button></>}
        {!inbound && doc.trangThai === "Đã duyệt" && <><button className="button button-secondary" onClick={() => setPrintMode("phiếu")}>In phiếu xuất</button>
          {doc.nguoiNhanHang && doc.diaChiGiao && <button className="button button-secondary" onClick={() => setPrintMode("tem")}>In tem vận chuyển</button>}</>}
      </div></section>}
    {printMode && doc && createPortal(<article id="wms-print"><h1>{printMode === "tem" ? "Tem vận chuyển" : "Phiếu xuất kho"} #{doc.maPX}</h1>
      <p>{doc.ngayXuat} · {doc.loai || "Xuất bán"} · {partner(doc)}</p>
      {doc.nguoiNhanHang && <p>Người nhận · {doc.nguoiNhanHang}</p>}{doc.diaChiGiao && <p>Địa chỉ · {doc.diaChiGiao}</p>}
      {printMode === "phiếu" && <>{lineTable}<p>Tổng tiền · {money(doc.tongTien)} đồng</p>
        {picks.map(p => <p key={p.id}>{product(p.maHH)} · Lô {p.maLo} · {p.viTri} · Thực xuất {p.thucLay}</p>)}
        <p>Người lập · NV #{doc.maNV}　 Người duyệt · {doc.nguoiDuyet || "—"}</p></>}</article>, document.body)}
  </section>;
}
