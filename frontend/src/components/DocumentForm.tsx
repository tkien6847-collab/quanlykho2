import { useState, type FormEvent } from "react";
import type { Customer, InventoryDocument, Product, Supplier } from "../types";

export type Catalog = {
  products: Product[];
  suppliers: Supplier[];
  customers: Pick<Customer, "maKH" | "hoTen">[];
};
export type DetailLine = {
  id: {maHH: string};
  maLo?: string;
  tinhTrang?: string;
  hanSuDung?: string;
  soLuongNhap?: number;
  soLuongXuat?: number;
  donGiaNhap?: number;
  donGiaXuat?: number;
};
type Row = { product: string; qty: string; price: string; lot: string; expiry: string; condition: string };
const emptyRow = (): Row => ({ product: "", qty: "1", price: "0", lot: "", expiry: "", condition: "Đạt" });
export const inboundKinds = ["Nhà cung cấp", "Khách trả", "Chuyển kho"];
export const outboundKinds = ["Xuất bán", "Trả nhà cung cấp", "Chuyển kho", "Xuất hủy"];

export default function DocumentForm({ inbound, catalog, doc, lines, busy, save, close }: {
  inbound: boolean; catalog: Catalog; doc?: InventoryDocument; lines?: DetailLine[]; busy: boolean;
  save: (body: object) => void; close: () => void;
}) {
  const kinds = inbound ? inboundKinds : outboundKinds;
  const [kind, setKind] = useState(doc?.loai || kinds[0]);
  const [date, setDate] = useState(doc?.ngayNhap || doc?.ngayXuat || new Date().toLocaleDateString("sv-SE"));
  const [partner, setPartner] = useState(String(doc?.maNCC || doc?.maKH || ""));
  const [warehouse, setWarehouse] = useState(doc?.khoDoiUng || "");
  const [note, setNote] = useState(doc?.ghiChu || "");
  const [recipient, setRecipient] = useState(doc?.nguoiNhanHang || "");
  const [address, setAddress] = useState(doc?.diaChiGiao || "");
  const [rows, setRows] = useState<Row[]>(lines?.length ? lines.map(l => ({
    product: String(l.id.maHH), qty: String(l.soLuongNhap ?? l.soLuongXuat),
    price: String(l.donGiaNhap ?? l.donGiaXuat), lot: l.maLo ?? "", expiry: l.hanSuDung ?? "", condition: l.tinhTrang || "Đạt",
  })) : [emptyRow()]);
  const supplier = kind === "Nhà cung cấp" || kind === "Trả nhà cung cấp";
  const customer = kind === "Khách trả" || kind === "Xuất bán";
  const change = (index: number, values: Partial<Row>) => setRows(current => current.map((r,i) => i === index ? {...r, ...values} : r));
  function submit(event: FormEvent) {
    event.preventDefault();
    save({
      loai: kind, [inbound ? "ngayNhap" : "ngayXuat"]: date, ghiChu: note,
      maNCC: supplier ? Number(partner) : null, maKH: customer ? Number(partner) : null,
      khoDoiUng: kind === "Chuyển kho" ? warehouse : null,
      ...(!inbound && {nguoiNhanHang: recipient.trim(), diaChiGiao: address.trim()}),
      chiTiet: rows.map(r => inbound ? {
        maHH: r.product, soLuongNhap: Number(r.qty), donGiaNhap: Number(r.price),
        maLo: r.lot.trim(), hanSuDung: r.expiry || null, tinhTrang: r.condition,
      } : { maHH: r.product, soLuongXuat: Number(r.qty), donGiaXuat: Number(r.price) }),
    });
  }
  return <form className="panel form-panel" onSubmit={submit}>
    <div className="panel-heading"><h2>{doc ? "Điều chỉnh phiếu" : inbound ? "Phiếu nhập tạm" : "Yêu cầu xuất hàng"}</h2>
      <button type="button" className="text-button" onClick={close}>Đóng</button></div>
    <fieldset disabled={busy} className="wms-fields">
      <div className="form-grid">
        <label className="field">Nghiệp vụ<select value={kind} onChange={e => {setKind(e.target.value); setPartner("");}}>
          {kinds.map(k => <option key={k}>{k}</option>)}</select></label>
        <label className="field">Ngày chứng từ<input type="date" required value={date} onChange={e => setDate(e.target.value)}/></label>
        {(supplier || customer) && <label className="field">{supplier ? "Nhà cung cấp" : "Khách hàng"}
          <select required value={partner} onChange={e => setPartner(e.target.value)}><option value="">Chọn đối tác</option>
            {supplier ? catalog.suppliers.filter(s => s.trangThai === "Hoạt động").map(s => <option key={s.maNCC} value={s.maNCC}>{s.tenNCC}</option>)
              : catalog.customers.map(c => <option key={c.maKH} value={c.maKH}>{c.hoTen}</option>)}</select></label>}
        {kind === "Chuyển kho" && <label className="field">{inbound ? "Kho chuyển đến" : "Kho nhận hàng"}<input required value={warehouse} maxLength={100} onChange={e => setWarehouse(e.target.value)}/></label>}
        <label className="field">Ghi chú<input maxLength={200} value={note} onChange={e => setNote(e.target.value)}/></label>
        {!inbound && kind !== "Xuất hủy" && <>
          <label className="field">Người nhận trên tem (nếu cần)<input maxLength={100} value={recipient} onChange={e => setRecipient(e.target.value)}/></label>
          <label className="field">Địa chỉ giao hàng<input maxLength={200} value={address} onChange={e => setAddress(e.target.value)}/></label></>}
      </div>
      {rows.map((r,i) => <div className="line-item-entry" key={i}><div className="line-item-title"><strong>Dòng hàng {i+1}</strong>
        {rows.length > 1 && <button type="button" className="text-button text-danger" onClick={() => setRows(current => current.filter((_,j) => j !== i))}>Xóa dòng</button>}</div>
        <div className="form-grid"><label className="field">Hàng hóa<select required value={r.product} onChange={e => {
          const id = e.target.value; change(i,{product:id,price:String(catalog.products.find(p => p.maHH === id)?.donGia ?? 0)});
        }}><option value="">Chọn hàng hóa</option>{catalog.products.map(p => <option key={p.maHH} value={p.maHH}>{p.tenHH} · #{p.maHH}</option>)}</select></label>
        <label className="field">{inbound ? "Số lượng thực nhận" : "Số lượng yêu cầu"}<input type="number" min={1} step={1} required value={r.qty} onChange={e => change(i,{qty:e.target.value})}/></label>
        <label className="field">Đơn giá (đồng)<input type="number" min={0} step={1} required value={r.price} onChange={e => change(i,{price:e.target.value})}/></label>
        {inbound && <><label className="field">Mã lô<input required maxLength={60} value={r.lot} onChange={e => change(i,{lot:e.target.value})}/></label>
          <label className="field">Hạn sử dụng (nếu có)<input type="date" value={r.expiry} onChange={e => change(i,{expiry:e.target.value})}/></label>
          <label className="field">Tình trạng<select value={r.condition} onChange={e => change(i,{condition:e.target.value})}>{["Đạt","Lỗi","Hư hỏng"].map(v => <option key={v}>{v}</option>)}</select></label></>}
        </div></div>)}
      <div className="wms-actions"><button type="button" className="button button-secondary" onClick={() => setRows(current => [...current, emptyRow()])}>+ Thêm dòng hàng</button>
        <button className="button button-primary">{inbound ? "Lưu phiếu tạm" : "Tạo Pick List"}</button></div>
    </fieldset>
  </form>;
}
