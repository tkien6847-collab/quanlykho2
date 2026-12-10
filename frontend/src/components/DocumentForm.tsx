import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { apiRequest } from "../services/api";
import type { CategoryOption, Customer, InventoryDocument, Product, StockLot, StorageSlot, Supplier } from "../types";
import QRScanner from "./QRScanner";

export type Catalog = {
  products: Product[];
  suppliers: Supplier[];
  customers: Pick<Customer, "maKH" | "hoTen">[];
  categories: CategoryOption[];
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
  productName: string;
  unit: string;
  categoryId: string;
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
  sameCategory: boolean;
  sameProduct: boolean;
  sameRack: boolean;
  compatible: boolean;
};
type ScannedFields = {
  code: string;
  customer: string;
  quantity: string;
  price: string;
  expiry: string;
  unit: string;
  productName: string;
};
type PendingScan = { scanned: ScannedFields; warnings: string[] };
type NewCustomer = Pick<Customer, "hoTen" | "soDienThoai" | "email" | "diaChi">;
const emptyNewCustomer: NewCustomer = {hoTen: "", soDienThoai: "", email: "", diaChi: ""};

const inboundKinds = ["Nhà cung cấp", "Khách trả"];
const outboundKinds = ["Xuất bán", "Trả nhà cung cấp", "Chuyển kho", "Xuất hủy"];
const emptyRow = (inbound: boolean): Row => ({
  product: "", productName: "", unit: "", categoryId: "", qty: "1", price: "0", lot: inbound ? "LO-01" : "", expiry: "", condition: "Đạt", allocations: {},
});
const highestLotNumber = (rows: Row[]) => rows.reduce((max, row) => {
    const match = /^LO-(\d+)$/i.exec(row.lot.trim());
    return Math.max(max, match ? Number(match[1]) : 0);
  }, 0);
const scanValue = (data: Record<string, unknown>, ...keys: string[]) => {
  const value = keys.map(key => data[key]).find(item => item !== undefined && item !== null);
  return value == null ? "" : String(value).trim();
};
function parseScannedFields(raw: string): ScannedFields {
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
  const code = scanValue(data, "maHH", "maHang", "productCode", "code") || (Object.keys(data).length ? "" : value);
  if (!code) throw new Error("QR thiếu mã hàng (maHH).");
  const quantity = scanValue(data, "soLuongNhap", "soLuongXuat", "soLuong", "quantity", "qty");
  const price = scanValue(data, "donGiaNhap", "donGiaXuat", "donGia", "unitPrice", "price");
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
  return {
    code,
    customer: scanValue(data, "maKH", "khachHang", "customer"),
    quantity,
    price,
    expiry,
    unit: scanValue(data, "donViTinh", "unit"),
    productName: scanValue(data, "tenHH", "tenHang", "productName"),
  };
}

export default function DocumentForm({ inbound, catalog, doc, lines, busy, save, close, onCustomerCreated }: {
  inbound: boolean; catalog: Catalog; doc?: InventoryDocument; lines?: DetailLine[]; busy: boolean;
  save: (body: object) => void; close: () => void;
  onCustomerCreated: (customer: Pick<Customer, "maKH" | "hoTen">) => void;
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
    productName: catalog.products.find(item => item.maHH === line.id.maHH)?.tenHH ?? "",
    unit: catalog.products.find(item => item.maHH === line.id.maHH)?.donViTinh ?? "",
    categoryId: String(catalog.products.find(item => item.maHH === line.id.maHH)?.maDM ?? ""),
    qty: String(line.soLuongNhap ?? line.soLuongXuat),
    price: String(line.donGiaNhap ?? line.donGiaXuat),
    lot: line.maLo ?? "",
    expiry: line.hanSuDung ?? "",
    condition: line.tinhTrang || "Đạt",
    allocations: Object.fromEntries((line.phanBoViTri ?? []).map(item => [item.maViTriCode, String(item.soLuong)])),
  })) : [emptyRow(inbound)]);
  const [lotSequence,setLotSequence] = useState(() => Math.max(rows.length, highestLotNumber(rows)) + 1);
  const [step, setStep] = useState<FormStep>("details");
  const [slots, setSlots] = useState<StorageSlot[]>([]);
  const [stockLots, setStockLots] = useState<StockLot[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [flowError, setFlowError] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pendingScan, setPendingScan] = useState<PendingScan | null>(null);
  const [expandedRacks, setExpandedRacks] = useState<Record<string, boolean>>({});
  const [customerCreateOpen, setCustomerCreateOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState<NewCustomer>(emptyNewCustomer);
  const [customerCreateError, setCustomerCreateError] = useState("");
  const [savingCustomer, setSavingCustomer] = useState(false);

  const supplier = kind === "Nhà cung cấp" || kind === "Trả nhà cung cấp";
  const customer = kind === "Khách trả" || kind === "Xuất bán";
  const legacyInboundKind = inbound && Boolean(doc?.loai) && !inboundKinds.includes(doc?.loai ?? "");
  const needsLocationWorkflow = inbound && !legacyInboundKind;
  const change = (index: number, values: Partial<Row>) => {
    setFlowError("");
    setRows(current => current.map((row, rowIndex) => rowIndex === index ? {...row, ...values} : row));
  };
  const addRow = () => {
    const nextNumber = Math.max(lotSequence, highestLotNumber(rows) + 1);
    setRows(current => [...current, {...emptyRow(inbound), lot: inbound ? `LO-${String(nextNumber).padStart(2, "0")}` : ""}]);
    if (inbound) setLotSequence(nextNumber + 1);
  };
  const matchedProduct = (code: string) => catalog.products.find(product => product.maHH === code.trim());
  async function createCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingCustomer) return;
    setCustomerCreateError("");
    setSavingCustomer(true);
    try {
      const customer = await apiRequest<Customer>("/api/khach-hang", {
        method: "POST",
        body: JSON.stringify({
          hoTen: newCustomer.hoTen.trim(),
          soDienThoai: newCustomer.soDienThoai.trim(),
          email: newCustomer.email.trim(),
          diaChi: newCustomer.diaChi.trim(),
        }),
      });
      onCustomerCreated({maKH: customer.maKH, hoTen: customer.hoTen});
      setPartner(String(customer.maKH));
      setNewCustomer(emptyNewCustomer);
      setCustomerCreateOpen(false);
    } catch (cause) {
      setCustomerCreateError(cause instanceof Error ? cause.message : "Không thể thêm khách hàng.");
    } finally {
      setSavingCustomer(false);
    }
  }
  function handleScannedCode(raw: string) {
    setFlowError("");
    let scanned: ScannedFields;
    try {
      scanned = parseScannedFields(raw);
    } catch (cause) {
      setFlowError(cause instanceof Error ? cause.message : "Không đọc được nội dung mã.");
      return;
    }

    const product = matchedProduct(scanned.code);
    if (!inbound && !product) {
      setFlowError(`Không tìm thấy hàng hóa có mã ${scanned.code} trong danh mục.`);
      return;
    }

    const warnings: string[] = [];
    if (!inbound && scanned.customer) {
      const selectedCustomer = catalog.customers.find(item =>
        String(item.maKH) === scanned.customer
        || item.hoTen.toLocaleLowerCase("vi") === scanned.customer.toLocaleLowerCase("vi"));
      if (!selectedCustomer) {
        warnings.push(`Không tìm thấy khách hàng "${scanned.customer}"; vui lòng chọn lại.`);
      }
    }

    if (product && scanned.unit && product.donViTinh.toLocaleLowerCase("vi") !== scanned.unit.toLocaleLowerCase("vi")) {
      warnings.push(`Đơn vị tính của mã hàng là "${product.donViTinh}", khác với mã quét.`);
    }

    setPendingScan({scanned, warnings});
  }

  function confirmScannedCode() {
    if (!pendingScan) return;
    const {scanned, warnings} = pendingScan;
    const product = matchedProduct(scanned.code);
    if (!inbound && scanned.customer) {
      const selectedCustomer = catalog.customers.find(item =>
        String(item.maKH) === scanned.customer
        || item.hoTen.toLocaleLowerCase("vi") === scanned.customer.toLocaleLowerCase("vi"));
      if (selectedCustomer) {
        setKind("Xuất bán");
        setPartner(String(selectedCustomer.maKH));
      }
    }

    const nextNumber = Math.max(lotSequence, highestLotNumber(rows) + 1);
    const emptyRowIndex = rows.findIndex(row =>
      !row.product && !row.productName && !row.unit && !row.categoryId
      && row.qty === "1" && row.price === "0" && !row.expiry
      && (!row.lot || /^LO-\d+$/i.test(row.lot)));
    const scannedRow: Row = {
      product: scanned.code,
      productName: product?.tenHH ?? scanned.productName,
      unit: product?.donViTinh ?? scanned.unit,
      categoryId: String(product?.maDM ?? ""),
      qty: scanned.quantity || "1",
      price: scanned.price || String(product?.donGia ?? 0),
      lot: inbound
        ? emptyRowIndex >= 0 && rows[emptyRowIndex].lot
          ? rows[emptyRowIndex].lot
          : `LO-${String(nextNumber).padStart(2, "0")}`
        : "",
      expiry: inbound ? scanned.expiry : "",
      condition: "Đạt",
      allocations: {},
    };
    const aggregateIndex = rows.findIndex(row =>
      row.product.trim() === scannedRow.product
      && (!inbound || row.expiry === scannedRow.expiry));
    if (aggregateIndex >= 0 && rows[aggregateIndex].price !== scannedRow.price) {
      warnings.push("Mã hàng/lô đã có dòng với đơn giá khác; số lượng được cộng vào dòng hiện có và giữ đơn giá cũ.");
    }
    if (aggregateIndex >= 0 && rows[aggregateIndex].unit !== scannedRow.unit) {
      warnings.push("Mã hàng/lô đã có dòng với đơn vị tính khác; số lượng được cộng vào dòng hiện có và giữ đơn vị cũ.");
    }
    const nextRows = aggregateIndex >= 0
      ? rows.map((row, index) => index === aggregateIndex
        ? {...row, qty: String(Number(row.qty) + Number(scannedRow.qty)), allocations: {}}
        : row).filter((_, index) => index !== emptyRowIndex)
      : emptyRowIndex >= 0
        ? rows.map((row, index) => index === emptyRowIndex ? scannedRow : row)
        : [...rows, scannedRow];
    setRows(nextRows);
    if (inbound && aggregateIndex < 0) {
      setLotSequence(Math.max(lotSequence, highestLotNumber(nextRows) + 1));
    }
    if (warnings.length) setFlowError(warnings.join(" "));
    setPendingScan(null);
  }

  function slotOptions(rowIndex: number): SlotOption[] {
    const row = rows[rowIndex];
    const productLocation = catalog.products.find(product => product.maHH === row.product.trim())?.viTriKe;
    const productLocationCode = productLocation?.toLocaleUpperCase("vi");
    const preferredSlot = slots.find(slot => slot.maViTriCode.toLocaleUpperCase("vi") === productLocationCode)
      ?? slots.find(slot => stockLots.some(lot =>
        lot.conLai > 0
        && lot.maHH === row.product.trim()
        && lot.viTri?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi")));
    const preferredRack = preferredSlot?.maKe;
    const options = slots.map(slot => {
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
      const productCategoryId = Number(row.categoryId || catalog.products.find(product => product.maHH === row.product.trim())?.maDM);
      const compatibleCategory = !slot.danhMucChoPhep?.length || slot.danhMucChoPhep.includes(productCategoryId);
      const sameCategory = !!slot.danhMucChoPhep?.includes(productCategoryId);
      const conflictingPlannedRow = rows.some((otherRow, otherIndex) =>
        otherIndex !== rowIndex
        && Number(otherRow.allocations[slot.maViTriCode] || 0) > 0
        && (otherRow.product.trim() !== row.product.trim() || otherRow.condition !== row.condition));
      const compatible = compatibleHome && compatibleLots && compatibleCategory && !conflictingPlannedRow;
      const available = Math.max(0, slot.sucChua - occupiedQuantity - selectedByOtherRows);
      return {
        slot,
        occupied,
        available,
        maxForRow: Math.max(0, available + selectedHere),
        sameCategory,
        sameProduct: occupied.length > 0 && occupied.every(lot => lot.maHH === row.product.trim()),
        sameRack: !!preferredRack && slot.maKe === preferredRack,
        compatible,
      };
    });
    return options.filter(option =>
      option.compatible && option.maxForRow > 0
      || Number(row.allocations[option.slot.maViTriCode] || 0) > 0
    ).sort((left, right) =>
      Number(right.sameCategory) - Number(left.sameCategory)
      || Number(right.sameProduct) - Number(left.sameProduct)
      || Number(right.sameRack) - Number(left.sameRack)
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
        tenHH: matchedProduct(row.product)?.tenHH ?? row.productName.trim(),
        donViTinh: matchedProduct(row.product)?.donViTinh ?? row.unit.trim(),
        maDM: matchedProduct(row.product)?.maDM ?? Number(row.categoryId),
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

  return <>
    <form className="panel form-panel document-form" onSubmit={event => void submit(event)}>
    <div className="panel-heading">
      <h2 id="document-form-title">{doc ? "Điều chỉnh phiếu" : inbound ? "Lập phiếu nhập" : "Yêu cầu xuất hàng"}</h2>
      <div className="flex flex-wrap items-center gap-2">
        {step === "details" && <button type="button" className="button button-secondary" disabled={busy || loadingLocations}
          onClick={() => setScannerOpen(true)}>Quét QR</button>}
        <button type="button" className="text-button" disabled={busy || loadingLocations} onClick={close}>Đóng</button>
      </div>
    </div>
    {step === "details" && <details className="mb-4 text-xs text-slate-500">
      <summary className="cursor-pointer">Định dạng QR hỗ trợ</summary>
      <p>Mỗi QR nên chứa một mặt hàng ở dạng JSON. Nhà cung cấp và danh mục chọn trong biểu mẫu; mã lô tự tăng khi thêm dòng.</p>
      <pre className="overflow-x-auto rounded bg-slate-50 p-2 text-xs">{`{"maHH":"SP-01","soLuongNhap":5,"donGiaNhap":12000,"hanSuDung":"2027-12-31","donViTinh":"Hộp","tenHH":"Sản phẩm"}`}</pre>
      <p className="mb-0">Phiếu xuất dùng maKH, maHH, soLuongXuat và donGiaXuat. Quét nhiều QR để thêm hoặc cộng dồn số lượng.</p>
    </details>}
    {scannerOpen && <QRScanner onDetected={handleScannedCode} onClose={() => setScannerOpen(false)} />}
    {pendingScan && <div className="document-scan-confirm-backdrop">
      <section className="panel document-scan-confirm" role="dialog" aria-modal="true" aria-labelledby="scan-confirm-title">
        <div className="panel-heading">
          <div><h2 id="scan-confirm-title">Xác nhận thông tin QR</h2></div>
          <button type="button" className="text-button" onClick={() => setPendingScan(null)}>Đóng</button>
        </div>
        {(() => {
          const scannedProduct = matchedProduct(pendingScan.scanned.code);
          return <div className="document-scan-summary">
            <div><span>Mã hàng</span><strong>{pendingScan.scanned.code}</strong></div>
            <div><span>Tên hàng</span><strong>{scannedProduct?.tenHH || pendingScan.scanned.productName || "Chưa có tên trong mã QR"}</strong></div>
            <div><span>Danh mục</span><strong>{scannedProduct?.tenDM || "Chưa xác định"}</strong></div>
            <div><span>Số lượng</span><strong>{pendingScan.scanned.quantity || "1"}</strong></div>
            <div><span>Đơn giá</span><strong>{pendingScan.scanned.price || scannedProduct?.donGia || 0}</strong></div>
            <div><span>Đơn vị</span><strong>{scannedProduct?.donViTinh || pendingScan.scanned.unit || "—"}</strong></div>
            {inbound && <div><span>Hạn sử dụng</span><strong>{pendingScan.scanned.expiry || "Không có"}</strong></div>}
            {!inbound && pendingScan.scanned.customer && <div><span>Khách hàng từ QR</span><strong>{pendingScan.scanned.customer}</strong></div>}
            {pendingScan.warnings.map(warning => <p className="document-scan-warning" key={warning}>{warning}</p>)}
          </div>;
        })()}
        <div className="wms-actions">
          <button type="button" className="button button-secondary" onClick={() => setPendingScan(null)}>Quét lại / Hủy</button>
          <button type="button" className="button button-primary" onClick={confirmScannedCode}>Xác nhận và điền</button>
        </div>
      </section>
    </div>}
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
            {supplier && <label className="field">Nhà cung cấp
              <select required value={partner} onChange={event => setPartner(event.target.value)}>
                <option value="">Chọn nhà cung cấp</option>
                {catalog.suppliers.filter(item => item.trangThai === "Hoạt động")
                  .map(item => <option key={item.maNCC} value={item.maNCC}>{item.tenNCC}</option>)}
              </select>
            </label>}
            {customer && <div className="field">
              <span>Khách hàng</span>
              <div className="customer-select-row">
                <select required aria-label="Khách hàng" value={partner} onChange={event => setPartner(event.target.value)}>
                  <option value="">Chọn khách hàng</option>
                  {catalog.customers.map(item => <option key={item.maKH} value={item.maKH}>{item.hoTen}</option>)}
                </select>
                {kind === "Xuất bán" && <button type="button" className="button button-secondary"
                  disabled={busy || savingCustomer}
                  onClick={() => {setCustomerCreateError(""); setCustomerCreateOpen(true);}}>
                  + Thêm mới
                </button>}
              </div>
            </div>}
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
            <label className="field">{inbound ? "Mã hàng hóa" : "Hàng hóa"}
              {inbound
                ? <input required maxLength={128} autoComplete="off" placeholder="Mã hàng hóa"
                    value={row.product} onChange={event => {
                      const code = event.target.value;
                      const existing = matchedProduct(row.product);
                      const match = matchedProduct(code);
                      change(index, {
                        product: code,
                        allocations: {},
                        ...(match ? {
                          price: String(match.donGia),
                          productName: match.tenHH,
                          unit: match.donViTinh,
                          categoryId: String(match.maDM ?? ""),
                        } : existing ? {productName: "", unit: "", categoryId: ""} : {}),
                      });
                    }} />
                : <select required value={row.product} onChange={event => {
                    const code = event.target.value;
                    const item = catalog.products.find(product => product.maHH === code);
                    change(index, {
                      product: code,
                      price: String(item?.donGia ?? 0),
                      productName: item?.tenHH ?? "",
                      unit: item?.donViTinh ?? "",
                    });
                  }}>
                    <option value="">Chọn hàng hóa</option>
                    {catalog.products.map(item => <option key={item.maHH} value={item.maHH}>{item.tenHH} · #{item.maHH}</option>)}
                  </select>}
              {inbound && matchedProduct(row.product) && <small className="text-slate-500">
                {matchedProduct(row.product)?.tenHH} · {row.unit || matchedProduct(row.product)?.donViTinh}
              </small>}
              {!inbound && row.unit && <small className="text-slate-500">{row.unit}</small>}
            </label>
            {inbound && <>
              {!matchedProduct(row.product) && <>
                <label className="field">Tên hàng hóa
                  <input required maxLength={100} value={row.productName}
                    onChange={event => change(index, {productName: event.target.value})} />
                </label>
                <label className="field">Đơn vị tính
                  <input required maxLength={20} value={row.unit}
                    onChange={event => change(index, {unit: event.target.value})} />
                </label>
              </>}
              <label className="field">Danh mục
                <select required={!matchedProduct(row.product)} disabled={!!matchedProduct(row.product)}
                  value={matchedProduct(row.product)?.maDM != null ? String(matchedProduct(row.product)?.maDM) : row.categoryId}
                  onChange={event => change(index, {categoryId: event.target.value})}>
                  <option value="">Chọn danh mục</option>
                  {catalog.categories.map(category => <option key={category.maDM} value={category.maDM}>{category.tenDM}</option>)}
                </select>
              </label>
            </>}
            <label className="field">{inbound ? "Số lượng" : "Số lượng yêu cầu"}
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
          <button type="button" className="button button-secondary" onClick={addRow}>+ Thêm dòng hàng</button>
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
              <h4 className="m-0 font-semibold">{item?.tenHH ?? (row.productName || row.product)} · Lô {row.lot} · {row.qty} cần nhập</h4>
              <span className={`text-sm ${allocated === Number(row.qty) ? "text-emerald-700" : "text-amber-700"}`}>
                Đã phân bổ {allocated}/{row.qty}
              </span>
            </div>
            <p className="mb-3 mt-0 text-sm font-medium text-indigo-700">
              {options[0] ? `Vị trí gợi ý: ${options[0].slot.maViTriCode}` : "Không có vị trí trống phù hợp."}
            </p>
            <div className="space-y-4">
              {Array.from(groups.entries()).map(([rack, rackOptions]) => {
                const expansionKey = `${rowIndex}:${rack}`;
                const expanded = expandedRacks[expansionKey] ?? false;
                const visibleOptions = expanded ? rackOptions : rackOptions.filter((option, index) =>
                  index < 9 || Number(row.allocations[option.slot.maViTriCode] || 0) > 0);
                const hiddenCount = rackOptions.length - visibleOptions.length;
                return <section key={rack} className="rounded-md bg-slate-50 p-3">
                  <h5 className="mb-2 mt-0 text-sm font-bold">{rack}</h5>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleOptions.map(option => {
                      const code = option.slot.maViTriCode;
                      const amount = row.allocations[code] ?? "";
                      const current = Number(amount || 0);
                      const quantityLimit = Math.min(option.maxForRow, Math.max(0, Number(row.qty) - (allocated - current)));
                      const disabled = (!option.compatible || quantityLimit === 0) && current === 0;
                      return <div key={code} className={`rounded-md border p-3 ${disabled ? "border-slate-200 bg-white opacity-60" : option.sameProduct ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white"}`}>
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-sm">{code}</strong>
                          <label className="flex items-center gap-2 text-xs">
                            Số lượng
                            <input aria-label={`Số lượng ${item?.tenHH ?? row.product} tại ${code}`}
                              className="w-20 rounded border border-slate-300 px-2 py-1"
                              type="number" min={0} max={quantityLimit} step={1}
                              disabled={disabled}
                              value={amount}
                              onChange={event => {
                                const value = event.target.value;
                                const requested = Number(value);
                                const nextValue = value === "" ? "" : String(Math.min(requested, quantityLimit));
                                change(rowIndex, {
                                  allocations: {...row.allocations, [code]: nextValue},
                                });
                              }} />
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
                  {(hiddenCount > 0 || expanded) && <button type="button" className="button button-secondary mt-2"
                    aria-expanded={expanded}
                    onClick={() => setExpandedRacks(current => ({...current, [expansionKey]: !expanded}))}>
                    {expanded ? "Thu gọn" : "Xem thêm"}
                  </button>}
                </section>;
              })}
              {!groups.size && <p className="m-0 text-sm text-slate-600">Không có vị trí khả dụng cho lô này.</p>}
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
            <h4 className="mb-2 mt-0 font-semibold">{item?.tenHH ?? (row.productName || row.product)} · {row.qty} · Lô {row.lot}</h4>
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
    </form>
    {customerCreateOpen && createPortal(
      <div className="modal-backdrop customer-create-backdrop" onMouseDown={event => {
        if (!savingCustomer && event.target === event.currentTarget) setCustomerCreateOpen(false);
      }}>
        <section className="details-modal customer-create-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-create-title">
          <div className="panel-heading">
            <h2 id="customer-create-title">Thêm khách hàng mới</h2>
            <button type="button" className="text-button" disabled={savingCustomer} onClick={() => setCustomerCreateOpen(false)}>Đóng</button>
          </div>
          {customerCreateError && <div className="alert alert-error" role="alert">{customerCreateError}</div>}
          <form className="form-stack" autoComplete="off" onSubmit={event => {
            event.stopPropagation();
            void createCustomer(event);
          }}>
            <label className="field">
              <span>Họ tên *</span>
              <input required maxLength={30} value={newCustomer.hoTen}
                onChange={event => setNewCustomer(current => ({...current, hoTen: event.target.value}))} />
            </label>
            <label className="field">
              <span>Số điện thoại *</span>
              <input required type="tel" maxLength={20} value={newCustomer.soDienThoai}
                onChange={event => setNewCustomer(current => ({...current, soDienThoai: event.target.value}))} />
            </label>
            <label className="field">
              <span>Email *</span>
              <input required type="email" maxLength={100} value={newCustomer.email}
                onChange={event => setNewCustomer(current => ({...current, email: event.target.value}))} />
            </label>
            <label className="field">
              <span>Địa chỉ *</span>
              <input required maxLength={200} value={newCustomer.diaChi}
                onChange={event => setNewCustomer(current => ({...current, diaChi: event.target.value}))} />
            </label>
            <button type="submit" className="button button-primary" disabled={savingCustomer}>
              {savingCustomer ? "Đang lưu..." : "Thêm khách hàng"}
            </button>
          </form>
        </section>
      </div>,
      document.body,
    )}
  </>;
}
