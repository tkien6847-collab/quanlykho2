import { useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { Customer, InventoryDocument, Product, StockLot, StorageSlot, Supplier } from "../types";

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
  phanBoViTri?: {maViTriCode: string; soLuong: number}[];
};
type Row = {
  product: string;
  qty: string;
  price: string;
  lot: string;
  expiry: string;
  condition: string;
  allocations: Record<string, string>;
};
type FormStep = "details" | "locations" | "review";
type SlotOption = {
  slot: StorageSlot;
  occupied: StockLot[];
  available: number;
  maxForRow: number;
  sameProduct: boolean;
  compatible: boolean;
};

const inboundKinds = ["Nhà cung cấp", "Khách trả"];
const outboundKinds = ["Xuất bán", "Trả nhà cung cấp", "Chuyển kho", "Xuất hủy"];
const emptyRow = (): Row => ({
  product: "", qty: "1", price: "0", lot: "", expiry: "", condition: "Đạt", allocations: {},
});

export default function DocumentForm({ inbound, catalog, doc, lines, busy, save, close }: {
  inbound: boolean; catalog: Catalog; doc?: InventoryDocument; lines?: DetailLine[]; busy: boolean;
  save: (body: object) => void; close: () => void;
}) {
  const [kind, setKind] = useState(doc?.loai || (inbound ? inboundKinds[0] : outboundKinds[0]));
  const [date, setDate] = useState(doc?.ngayNhap || doc?.ngayXuat || new Date().toLocaleDateString("sv-SE"));
  const [partner, setPartner] = useState(String(doc?.maNCC || doc?.maKH || ""));
  const [warehouse, setWarehouse] = useState(doc?.khoDoiUng || "");
  const [note, setNote] = useState(doc?.ghiChu || "");
  const [recipient, setRecipient] = useState(doc?.nguoiNhanHang || "");
  const [address, setAddress] = useState(doc?.diaChiGiao || "");
  const [rows, setRows] = useState<Row[]>(lines?.length ? lines.map(line => ({
    product: String(line.id.maHH),
    qty: String(line.soLuongNhap ?? line.soLuongXuat),
    price: String(line.donGiaNhap ?? line.donGiaXuat),
    lot: line.maLo ?? "",
    expiry: line.hanSuDung ?? "",
    condition: line.tinhTrang || "Đạt",
    allocations: Object.fromEntries((line.phanBoViTri ?? []).map(item => [item.maViTriCode, String(item.soLuong)])),
  })) : [emptyRow()]);
  const [step, setStep] = useState<FormStep>("details");
  const [slots, setSlots] = useState<StorageSlot[]>([]);
  const [stockLots, setStockLots] = useState<StockLot[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [flowError, setFlowError] = useState("");

  const supplier = kind === "Nhà cung cấp" || kind === "Trả nhà cung cấp";
  const customer = kind === "Khách trả" || kind === "Xuất bán";
  const legacyInboundKind = inbound && Boolean(doc?.loai) && !inboundKinds.includes(doc?.loai ?? "");
  const needsLocationWorkflow = inbound && !legacyInboundKind;
  const change = (index: number, values: Partial<Row>) => {
    setFlowError("");
    setRows(current => current.map((row, rowIndex) => rowIndex === index ? {...row, ...values} : row));
  };
  const matchedProduct = (code: string) => catalog.products.find(product => product.maHH === code.trim());

  function slotOptions(rowIndex: number): SlotOption[] {
    const row = rows[rowIndex];
    return slots.map(slot => {
      const code = slot.maViTriCode.toLocaleUpperCase("vi");
      const occupied = stockLots.filter(lot => lot.conLai > 0 && lot.viTri?.toLocaleUpperCase("vi") === code);
      const occupiedQuantity = occupied.reduce((total, lot) => total + lot.conLai, 0);
      const selectedHere = Number(row.allocations[slot.maViTriCode] || 0);
      const selectedByOtherRows = rows.reduce((total, otherRow, otherIndex) =>
        total + (otherIndex === rowIndex ? 0 : Number(otherRow.allocations[slot.maViTriCode] || 0)), 0);
      const homeProduct = catalog.products.find(product =>
        product.viTriKe?.toLocaleUpperCase("vi") === code)?.maHH;
      const compatibleHome = !homeProduct || homeProduct === row.product.trim();
      const compatibleLots = occupied.length === 0 || occupied.every(lot =>
        lot.maHH === row.product.trim() && lot.tinhTrang === row.condition);
      const conflictingPlannedRow = rows.some((otherRow, otherIndex) =>
        otherIndex !== rowIndex
        && Number(otherRow.allocations[slot.maViTriCode] || 0) > 0
        && (otherRow.product.trim() !== row.product.trim() || otherRow.condition !== row.condition));
      const compatible = compatibleHome && compatibleLots && !conflictingPlannedRow;
      const available = Math.max(0, slot.sucChua - occupiedQuantity - selectedByOtherRows);
      return {
        slot,
        occupied,
        available,
        maxForRow: Math.max(0, available + selectedHere),
        sameProduct: occupied.length > 0 && occupied.every(lot => lot.maHH === row.product.trim()),
        compatible,
      };
    }).sort((left, right) =>
      Number(right.sameProduct) - Number(left.sameProduct)
      || left.slot.maViTriCode.localeCompare(right.slot.maViTriCode, "vi", { numeric: true }));
  }

  function allocationError(): string {
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const total = Object.values(row.allocations).reduce((sum, value) => sum + Number(value || 0), 0);
      if (total !== Number(row.qty)) {
        return `Chọn vị trí cho đủ ${row.qty} sản phẩm ở dòng ${index + 1} (đã phân bổ ${total}).`;
      }
      for (const [code, amount] of Object.entries(row.allocations)) {
        const quantity = Number(amount || 0);
        if (quantity <= 0) continue;
        const option = slotOptions(index).find(item => item.slot.maViTriCode === code);
        if (!option || !option.compatible || quantity > option.maxForRow) {
          return `Vị trí ${code} không còn phù hợp hoặc không đủ sức chứa. Vui lòng chọn lại.`;
        }
      }
    }
    return "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlowError("");
    if (!needsLocationWorkflow) {
      save(buildRequest());
      return;
    }
    if (step === "details") {
      const missingProduct = rows.findIndex(row => !matchedProduct(row.product));
      if (missingProduct >= 0) {
        setFlowError(`Mã hàng ở dòng ${missingProduct + 1} chưa có trong danh mục hàng hóa.`);
        return;
      }
      setLoadingLocations(true);
      try {
        const [locationData, lotData] = await Promise.all([
          apiRequest<StorageSlot[]>("/api/vi-tri-kho"),
          apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo"),
        ]);
        if (locationData.length === 0) {
          setFlowError("Chưa có vị trí kho. Hãy tạo dãy kệ trước khi lập phiếu nhập.");
          return;
        }
        setSlots(locationData);
        setStockLots(lotData);
        setStep("locations");
      } catch (cause) {
        setFlowError(cause instanceof Error ? cause.message : "Không thể tải vị trí kho.");
      } finally {
        setLoadingLocations(false);
      }
      return;
    }
    if (step === "locations") {
      const error = allocationError();
      if (error) {
        setFlowError(error);
        return;
      }
      setStep("review");
      return;
    }
    save(buildRequest());
  }

  function buildRequest() {
    return {
      loai: kind,
      [inbound ? "ngayNhap" : "ngayXuat"]: date,
      ghiChu: note,
      maNCC: supplier ? Number(partner) : null,
      maKH: customer ? Number(partner) : null,
      khoDoiUng: kind === "Chuyển kho" ? warehouse : null,
      ...(!inbound && {nguoiNhanHang: recipient.trim(), diaChiGiao: address.trim()}),
      chiTiet: rows.map(row => inbound ? {
        maHH: row.product.trim(),
        soLuongNhap: Number(row.qty),
        donGiaNhap: Number(row.price),
        maLo: row.lot.trim(),
        hanSuDung: row.expiry || null,
        tinhTrang: row.condition,
        phanBoViTri: Object.entries(row.allocations)
          .filter(([, quantity]) => Number(quantity) > 0)
          .map(([maViTriCode, quantity]) => ({maViTriCode, soLuong: Number(quantity)})),
      } : {
        maHH: row.product,
        soLuongXuat: Number(row.qty),
        donGiaXuat: Number(row.price),
      }),
    };
  }

  const partnerName = supplier
    ? catalog.suppliers.find(item => String(item.maNCC) === partner)?.tenNCC
    : catalog.customers.find(item => String(item.maKH) === partner)?.hoTen;

  return <form className={`panel form-panel ${inbound ? "max-h-[calc(100dvh-2rem)] overflow-y-auto" : ""}`}
    onSubmit={event => void submit(event)}>
    <div className="panel-heading">
      <h2 id="document-form-title">{doc ? "Điều chỉnh phiếu" : inbound ? "Lập phiếu nhập" : "Yêu cầu xuất hàng"}</h2>
      <button type="button" className="text-button" disabled={busy || loadingLocations} onClick={close}>Đóng</button>
    </div>
    {needsLocationWorkflow && <div className="mb-5 flex flex-wrap gap-2 text-sm" aria-label="Các bước lập phiếu nhập">
      {(["details", "locations", "review"] as const).map((current, index) => (
        <span key={current} className={`rounded-full px-3 py-1 ${step === current ? "bg-indigo-100 font-semibold text-indigo-800" : "bg-slate-100 text-slate-600"}`}>
          {index + 1}. {["Thông tin phiếu", "Chọn vị trí", "Xem lại"][index]}
        </span>
      ))}
    </div>}
    <fieldset disabled={busy || loadingLocations} className="wms-fields">
      {step === "details" && <>
        <div className="form-grid">
          <div className="grid content-start gap-3">
            <label className="field">Nghiệp vụ
              {legacyInboundKind
                ? <input readOnly value={kind} />
                : <select value={kind} onChange={event => {setKind(event.target.value); setPartner("");}}>
                    {(inbound
                      ? [{value: "Nhà cung cấp", label: "Nhập hàng"}, {value: "Khách trả", label: "Trả hàng"}]
                      : outboundKinds.map(value => ({value, label: value})))
                      .map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>}
            </label>
            {(supplier || customer) && <label className="field">{supplier ? "Nhà cung cấp" : "Khách hàng"}
              <select required value={partner} onChange={event => setPartner(event.target.value)}>
                <option value="">Chọn {supplier ? "nhà cung cấp" : "khách hàng"}</option>
                {supplier
                  ? catalog.suppliers.filter(item => item.trangThai === "Hoạt động")
                    .map(item => <option key={item.maNCC} value={item.maNCC}>{item.tenNCC}</option>)
                  : catalog.customers.map(item => <option key={item.maKH} value={item.maKH}>{item.hoTen}</option>)}
              </select>
            </label>}
          </div>
          <div className="grid content-start gap-3">
            <label className="field">Ngày chứng từ
              <input type="date" required value={date} onChange={event => setDate(event.target.value)} />
            </label>
            {kind === "Chuyển kho" && <label className="field">{inbound ? "Kho chuyển đến" : "Kho nhận hàng"}
              <input required value={warehouse} maxLength={100} onChange={event => setWarehouse(event.target.value)} />
            </label>}
            <label className="field">Ghi chú
              <input maxLength={200} value={note} onChange={event => setNote(event.target.value)} />
            </label>
          </div>
          {!inbound && kind !== "Xuất hủy" && <>
            <label className="field">Người nhận trên tem (nếu cần)
              <input maxLength={100} value={recipient} onChange={event => setRecipient(event.target.value)} />
            </label>
            <label className="field">Địa chỉ giao hàng
              <input maxLength={200} value={address} onChange={event => setAddress(event.target.value)} />
            </label>
          </>}
        </div>
        {rows.map((row, index) => <div className="line-item-entry" key={index}>
          <div className="line-item-title">
            <strong>Dòng hàng {index + 1}</strong>
            {rows.length > 1 && <button type="button" className="text-button text-danger"
              onClick={() => setRows(current => current.filter((_, rowIndex) => rowIndex !== index))}>Xóa dòng</button>}
          </div>
          <div className="form-grid">
            <label className="field">{inbound ? "Mã hàng hóa (nhập tay)" : "Hàng hóa"}
              {inbound
                ? <input required maxLength={128} autoComplete="off" placeholder="Nhập mã hàng"
                    value={row.product} onChange={event => change(index, {product: event.target.value, allocations: {}})} />
                : <select required value={row.product} onChange={event => {
                    const code = event.target.value;
                    change(index, {product: code, price: String(catalog.products.find(item => item.maHH === code)?.donGia ?? 0)});
                  }}>
                    <option value="">Chọn hàng hóa</option>
                    {catalog.products.map(item => <option key={item.maHH} value={item.maHH}>{item.tenHH} · #{item.maHH}</option>)}
                  </select>}
              {inbound && matchedProduct(row.product) && <small className="text-slate-500">{matchedProduct(row.product)?.tenHH}</small>}
            </label>
            <label className="field">{inbound ? "Số lượng thực nhận" : "Số lượng yêu cầu"}
              <input type="number" min={1} step={1} required value={row.qty}
                onChange={event => change(index, {qty: event.target.value})} />
            </label>
            <label className="field">Đơn giá (đồng)
              <input type="number" min={0} step={1} required value={row.price}
                onChange={event => change(index, {price: event.target.value})} />
            </label>
            {inbound && <>
              <label className="field">Mã lô
                <input required maxLength={60} placeholder="LO-01" value={row.lot}
                  onChange={event => change(index, {lot: event.target.value})} />
              </label>
              <label className="field">Hạn sử dụng (nếu có)
                <input type="date" value={row.expiry} onChange={event => change(index, {expiry: event.target.value})} />
              </label>
            </>}
          </div>
        </div>)}
        <div className="wms-actions">
          <button type="button" className="button button-secondary" onClick={() => setRows(current => [...current, emptyRow()])}>+ Thêm dòng hàng</button>
          <button type="submit" className="button button-primary" disabled={loadingLocations}>
            {needsLocationWorkflow ? loadingLocations ? "Đang tải vị trí..." : "Chọn vị trí" : inbound ? "Lập phiếu nhập" : "Lập phiếu xuất"}
          </button>
        </div>
      </>}

      {step === "locations" && <div className="space-y-5">
        <div>
          <h3 className="m-0 text-base font-semibold">Chọn vị trí nhập kho</h3>
          <p className="mt-1 text-sm text-slate-600">Có thể chia số lượng của một dòng hàng sang nhiều ô. Vị trí đang có cùng hàng hóa được ưu tiên hiển thị trước.</p>
        </div>
        {rows.map((row, rowIndex) => {
          const item = matchedProduct(row.product);
          const options = slotOptions(rowIndex);
          const groups = new Map<string, SlotOption[]>();
          options.forEach(option => {
            const group = groups.get(option.slot.maKe) ?? [];
            group.push(option);
            groups.set(option.slot.maKe, group);
          });
          const allocated = Object.values(row.allocations).reduce((sum, value) => sum + Number(value || 0), 0);
          return <section key={rowIndex} className="rounded-lg border border-slate-200 p-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="m-0 font-semibold">{item?.tenHH ?? row.product} · {row.qty} cần nhập</h4>
              <span className={`text-sm ${allocated === Number(row.qty) ? "text-emerald-700" : "text-amber-700"}`}>
                Đã phân bổ {allocated}/{row.qty}
              </span>
            </div>
            <div className="space-y-4">
              {Array.from(groups.entries()).map(([rack, rackOptions]) => <section key={rack} className="rounded-md bg-slate-50 p-3">
                <h5 className="mb-2 mt-0 text-sm font-bold">{rack}</h5>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {rackOptions.map(option => {
                    const code = option.slot.maViTriCode;
                    const amount = row.allocations[code] ?? "";
                    const current = Number(amount || 0);
                    const disabled = !option.compatible && current === 0 || option.maxForRow === 0 && current === 0;
                    return <div key={code} className={`rounded-md border p-3 ${disabled ? "border-slate-200 bg-white opacity-60" : option.sameProduct ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm">{code}</strong>
                        <label className="flex items-center gap-2 text-xs">
                          SL
                          <input aria-label={`Số lượng ${item?.tenHH ?? row.product} tại ${code}`}
                            className="w-20 rounded border border-slate-300 px-2 py-1"
                            type="number" min={0} max={option.maxForRow} step={1}
                            disabled={disabled}
                            value={amount}
                            onChange={event => change(rowIndex, {
                              allocations: {...row.allocations, [code]: event.target.value},
                            })} />
                        </label>
                      </div>
                      <p className="mb-0 mt-2 text-xs text-slate-600">
                        Còn sức chứa: {option.available}/{option.slot.sucChua}
                      </p>
                      <p className="mb-0 mt-1 text-xs text-slate-600">
                        {option.occupied.length > 0
                          ? option.sameProduct ? `Đang chứa ${item?.tenHH ?? row.product}` : "Đang chứa mặt hàng khác"
                          : "Đang trống"}
                        {!option.compatible && option.occupied.length > 0 && " · Không thể nhập chung"}
                      </p>
                    </div>;
                  })}
                </div>
              </section>)}
            </div>
          </section>;
        })}
      </div>}

      {step === "review" && <div className="space-y-4">
        <h3 className="m-0 text-base font-semibold">Xem lại phiếu nhập</h3>
        <div className="grid gap-2 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <p className="m-0"><strong>Nghiệp vụ:</strong> {kind === "Nhà cung cấp" ? "Nhập hàng" : "Trả hàng"}</p>
          <p className="m-0"><strong>{supplier ? "Nhà cung cấp" : "Khách hàng"}:</strong> {partnerName || "—"}</p>
          <p className="m-0"><strong>Ngày:</strong> {date}</p>
          <p className="m-0"><strong>Ghi chú:</strong> {note || "—"}</p>
        </div>
        {rows.map((row, index) => {
          const item = matchedProduct(row.product);
          const locations = Object.entries(row.allocations).filter(([, quantity]) => Number(quantity) > 0);
          return <section key={index} className="rounded-lg border border-slate-200 p-4">
            <h4 className="mb-2 mt-0 font-semibold">{item?.tenHH ?? row.product} · {row.qty} · Lô {row.lot}</h4>
            <ul className="m-0 list-inside list-disc text-sm text-slate-700">
              {locations.map(([code, quantity]) => <li key={code}>{code}: {quantity} sản phẩm</li>)}
            </ul>
          </section>;
        })}
      </div>}

      {!!flowError && <p className="alert alert-error mt-4" role="alert">{flowError}</p>}
      {needsLocationWorkflow && step !== "details" && <div className="wms-actions mt-5">
        <button type="button" className="button button-secondary" onClick={() => {setFlowError(""); setStep(step === "review" ? "locations" : "details");}}>
          Quay lại
        </button>
        {step === "locations"
          ? <button type="submit" className="button button-primary">Tiếp tục xem lại</button>
          : <button type="submit" className="button button-primary">Tạo phiếu nhập</button>}
      </div>}
    </fieldset>
  </form>;
}
