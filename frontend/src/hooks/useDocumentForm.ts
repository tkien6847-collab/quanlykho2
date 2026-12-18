import { useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { Customer, StockLot, StorageSlot } from "../types";
import type {
  DocumentFormProps,
  Row,
  FormStep,
  SlotOption,
  ScannedFields,
  PendingScan,
  NewCustomer,
} from "../components/document-form/types";
import {
  emptyNewCustomer,
  inboundKinds,
  outboundKinds,
  emptyRow,
  highestLotNumber,
  parseScannedFields,
} from "../utils/documentForm";

// Giữ state và các lời gọi API ở một nơi; các component con chỉ hiển thị và gọi lại handler.
export default function useDocumentForm({
  inbound,
  catalog,
  doc,
  lines,
  initialLine,
  busy,
  save,
  close,
  onCustomerCreated,
}: DocumentFormProps) {
  const [kind, setKind] = useState(doc?.loai || (inbound ? inboundKinds[0] : outboundKinds[0]));
  const [date, setDate] = useState(
    doc?.ngayNhap || doc?.ngayXuat || new Date().toLocaleDateString("sv-SE"),
  );
  const [partner, setPartner] = useState(String(doc?.maNCC || doc?.maKH || ""));
  const [warehouse, setWarehouse] = useState(doc?.khoDoiUng || "");
  const [note, setNote] = useState(doc?.ghiChu || "");
  const [recipient, setRecipient] = useState(doc?.nguoiNhanHang || "");
  const [address, setAddress] = useState(doc?.diaChiGiao || "");
  const [rows, setRows] = useState<Row[]>(
    lines?.length
      ? lines.map((line) => ({
          product: String(line.id.maHH),
          productName: catalog.products.find((item) => item.maHH === line.id.maHH)?.tenHH ?? "",
          unit: catalog.products.find((item) => item.maHH === line.id.maHH)?.donViTinh ?? "",
          categoryId: String(
            catalog.products.find((item) => item.maHH === line.id.maHH)?.maDM ?? "",
          ),
          qty: String(line.soLuongNhap ?? line.soLuongXuat),
          price: String(line.donGiaNhap ?? line.donGiaXuat),
          lot: line.maLo ?? "",
          manufactured: line.ngaySanXuat ?? "",
          expiry: line.hanSuDung ?? "",
          condition: line.tinhTrang || "Đạt",
          allocations: Object.fromEntries(
            (line.phanBoViTri ?? []).map((item) => [item.maViTriCode, String(item.soLuong)]),
          ),
        }))
      : initialLine
        ? [{
            product: String(initialLine.id.maHH),
            productName: catalog.products.find((item) => item.maHH === initialLine.id.maHH)?.tenHH ?? "",
            unit: catalog.products.find((item) => item.maHH === initialLine.id.maHH)?.donViTinh ?? "",
            categoryId: String(
              catalog.products.find((item) => item.maHH === initialLine.id.maHH)?.maDM ?? "",
            ),
            qty: String(initialLine.soLuongXuat ?? initialLine.soLuongNhap ?? 1),
            price: String(initialLine.donGiaXuat ?? initialLine.donGiaNhap ?? catalog.products.find((item) => item.maHH === initialLine.id.maHH)?.donGia ?? 0),
            lot: initialLine.maLo ?? "",
            manufactured: initialLine.ngaySanXuat ?? "",
            expiry: initialLine.hanSuDung ?? "",
            condition: "Đạt",
            allocations: {},
          }]
        : [emptyRow(inbound)],
  );
  const [lotSequence, setLotSequence] = useState(
    () => Math.max(rows.length, highestLotNumber(rows)) + 1,
  );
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

  const legacyInboundKind =
    inbound && Boolean(doc?.loai) && !inboundKinds.includes(doc?.loai ?? "");

  // Phiếu nhập theo luồng hiện tại đi qua ba bước: thông tin, phân bổ vị trí, xem lại.
  const needsLocationWorkflow = inbound && !legacyInboundKind;

  const change = (index: number, values: Partial<Row>) => {
    setFlowError("");
    setRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...values } : row)),
    );
  };

  const addRow = () => {
    const nextNumber = Math.max(lotSequence, highestLotNumber(rows) + 1);
    setRows((current) => [
      ...current,
      { ...emptyRow(inbound), lot: inbound ? `LO-${String(nextNumber).padStart(2, "0")}` : "" },
    ]);
    if (inbound) setLotSequence(nextNumber + 1);
  };

  const matchedProduct = (code: string) =>
    catalog.products.find((product) => product.maHH === code.trim());

  const scannedCategory = (value: string) =>
    catalog.categories.find(
      (category) =>
        String(category.maDM) === value ||
        category.tenDM.toLocaleLowerCase("vi") === value.toLocaleLowerCase("vi"),
    );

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
      onCustomerCreated({ maKH: customer.maKH, hoTen: customer.hoTen, soDienThoai: customer.soDienThoai });
      setPartner(String(customer.maKH));
      setNewCustomer(emptyNewCustomer);
      setCustomerCreateOpen(false);
    } catch (cause) {
      setCustomerCreateError(cause instanceof Error ? cause.message : "Không thể thêm khách hàng.");
    } finally {
      setSavingCustomer(false);
    }
  }

  // Đối chiếu mã QR với danh mục và gom cảnh báo để người dùng xác nhận trước khi thêm dòng.
  async function handleScannedCode(raw: string) {
    setFlowError("");
    let scanned: ScannedFields;
    try {
      scanned = parseScannedFields(raw, inbound);
    } catch (cause) {
      setFlowError(cause instanceof Error ? cause.message : "Không đọc được nội dung mã.");
      return;
    }

    if ((inbound && supplier) || scanned.supplierSku || !matchedProduct(scanned.code)) {
      try {
        const supplierSku = (scanned.supplierSku || scanned.code).trim();
        const mappings = await apiRequest<{ maNCC: number; maHH: string; maSku: string }[]>(
          `/api/nha-cung-cap/sku/lookup?maSku=${encodeURIComponent(supplierSku)}`,
        );
        const availableMappings = inbound ? mappings.filter((item) =>
          catalog.suppliers.some((entry) => entry.maNCC === item.maNCC && entry.trangThai === "Hoạt động"),
        ) : mappings;
        const candidates = inbound && supplier && partner
          ? availableMappings.filter((item) => String(item.maNCC) === partner)
          : availableMappings;
        const productCodes = [...new Set(candidates.map((item) => item.maHH))];
        if (productCodes.length > 1 || (inbound && supplier && candidates.length > 1)) {
          setFlowError(inbound && supplier
            ? "SKU này có ở nhiều nhà cung cấp. Hãy chọn nhà cung cấp rồi quét lại."
            : "SKU này ánh xạ tới nhiều hàng hóa. Hãy báo quản lý kiểm tra mã SKU.");
          return;
        }
        const mapped = candidates[0];
        if (mapped) {
          if (inbound && supplier) setPartner(String(mapped.maNCC));
          scanned = {
            ...scanned,
            code: mapped.maHH,
            supplierSku: mapped.maSku,
            price: "",
            unit: "",
            productName: "",
            category: "",
          };
        } else if ((inbound && supplier) || !matchedProduct(scanned.code)) {
          setFlowError(inbound ? "báo cho quản lý về mặt hàng mới" : `Không tìm thấy hàng hóa cho mã ${supplierSku}.`);
          return;
        }
      } catch (cause) {
        setFlowError(cause instanceof Error ? cause.message : "Không tra được mã hàng nhà cung cấp.");
        return;
      }
      if (!matchedProduct(scanned.code)) {
        setFlowError(inbound ? "báo cho quản lý về mặt hàng mới" : `Không tìm thấy hàng hóa có mã ${scanned.code} trong danh mục.`);
        return;
      }
    }
    const product = matchedProduct(scanned.code);
    if (!product) {
      setFlowError(inbound ? "báo cho quản lý về mặt hàng mới" : `Không tìm thấy hàng hóa có mã ${scanned.code} trong danh mục.`);
      return;
    }
    if (inbound && !catalog.categories.some((category) => category.maDM === product.maDM)) {
      setFlowError(`Danh mục "${product.tenDM || `#${product.maDM}`}" đã ngừng hoạt động, không thể nhập hàng.`);
      return;
    }

    const warnings: string[] = [];
    if (!inbound && scanned.customer) {
      const selectedCustomer = catalog.customers.find(
        (item) =>
          String(item.maKH) === scanned.customer ||
          item.hoTen.toLocaleLowerCase("vi") === scanned.customer.toLocaleLowerCase("vi"),
      );
      if (!selectedCustomer) {
        warnings.push(`Không tìm thấy khách hàng "${scanned.customer}"; vui lòng chọn lại.`);
      }
    }

    if (
      product &&
      scanned.unit &&
      product.donViTinh.toLocaleLowerCase("vi") !== scanned.unit.toLocaleLowerCase("vi")
    ) {
      warnings.push(`Đơn vị tính của mã hàng là "${product.donViTinh}", khác với mã quét.`);
    }

    setPendingScan({ scanned, warnings });
  }

  const scanDateError = !inbound || !pendingScan ? ""
    : pendingScan.scanned.manufactured && pendingScan.scanned.manufactured > date
      ? "Ngày sản xuất không được sau ngày chứng từ."
      : pendingScan.scanned.manufactured && pendingScan.scanned.expiry && pendingScan.scanned.manufactured > pendingScan.scanned.expiry
        ? "Hạn sử dụng không được trước ngày sản xuất." : "";

  function confirmScannedCode() {
    if (!pendingScan) return;
    if (scanDateError) return;
    const { scanned, warnings } = pendingScan;
    const product = matchedProduct(scanned.code);
    if (!inbound && scanned.customer) {
      const selectedCustomer = catalog.customers.find(
        (item) =>
          String(item.maKH) === scanned.customer ||
          item.hoTen.toLocaleLowerCase("vi") === scanned.customer.toLocaleLowerCase("vi"),
      );
      if (selectedCustomer) {
        setKind("Xuất bán");
        setPartner(String(selectedCustomer.maKH));
      }
    }

    const nextNumber = Math.max(lotSequence, highestLotNumber(rows) + 1);
    const emptyRowIndex = rows.findIndex(
      (row) =>
        !row.product &&
        !row.productName &&
        !row.unit &&
        !row.categoryId &&
        row.qty === "1" &&
        row.price === "0" &&
        !row.manufactured &&
        !row.expiry &&
        (!row.lot || /^LO-\d+$/i.test(row.lot)),
    );
    // Ưu tiên tên, đơn vị và danh mục của hàng đã có trên hệ thống; hàng mới lấy từ QR.
    const scannedRow: Row = {
      product: scanned.code,
      supplierSku: inbound ? scanned.supplierSku : undefined,
      productName: product?.tenHH ?? scanned.productName,
      unit: product?.donViTinh ?? scanned.unit,
      categoryId: String(product?.maDM ?? scannedCategory(scanned.category)?.maDM ?? ""),
      qty: scanned.quantity || (inbound ? "" : "1"),
      price: scanned.price || String(product?.donGia ?? 0),
      lot: inbound
        ? emptyRowIndex >= 0 && rows[emptyRowIndex].lot
          ? rows[emptyRowIndex].lot
          : `LO-${String(nextNumber).padStart(2, "0")}`
        : "",
      manufactured: inbound ? scanned.manufactured : "",
      expiry: inbound ? scanned.expiry : "",
      condition: "Đạt",
      allocations: {},
    };
    // Nhập kho chỉ cộng dồn khi cùng mã hàng, NSX và HSD; đổi số lượng thì phải phân bổ lại.
    const aggregateIndex = rows.findIndex(
      (row) =>
        !!scannedRow.qty && !!row.qty && row.product.trim() === scannedRow.product &&
        (!inbound ||
          (row.manufactured === scannedRow.manufactured && row.expiry === scannedRow.expiry)),
    );
    if (aggregateIndex >= 0 && rows[aggregateIndex].price !== scannedRow.price) {
      warnings.push(
        "Mã hàng/lô đã có dòng với đơn giá khác; số lượng được cộng vào dòng hiện có và giữ đơn giá cũ.",
      );
    }
    if (aggregateIndex >= 0 && rows[aggregateIndex].unit !== scannedRow.unit) {
      warnings.push(
        "Mã hàng/lô đã có dòng với đơn vị tính khác; số lượng được cộng vào dòng hiện có và giữ đơn vị cũ.",
      );
    }
    const nextRows =
      aggregateIndex >= 0
        ? rows
            .map((row, index) =>
              index === aggregateIndex
                ? { ...row, qty: String(Number(row.qty) + Number(scannedRow.qty)), allocations: {} }
                : row,
            )
            .filter((_, index) => index !== emptyRowIndex)
        : emptyRowIndex >= 0
          ? rows.map((row, index) => (index === emptyRowIndex ? scannedRow : row))
          : [...rows, scannedRow];
    setRows(nextRows);
    if (inbound && aggregateIndex < 0) {
      setLotSequence(Math.max(lotSequence, highestLotNumber(nextRows) + 1));
    }
    if (warnings.length) setFlowError(warnings.join(" "));
    setPendingScan(null);
  }

  // Gợi ý ô theo sức chứa còn lại, danh mục, mã hàng và tình trạng của hàng đang cất.
  function slotOptions(rowIndex: number): SlotOption[] {
    const row = rows[rowIndex];
    if (matchedProduct(row.product)?.trangThai === "Ngừng hoạt động") return [];
    const productLocation = catalog.products.find(
      (product) => product.maHH === row.product.trim(),
    )?.viTriKe;
    const productLocationCode = productLocation?.toLocaleUpperCase("vi");
    const preferredSlot =
      slots.find((slot) => slot.maViTriCode.toLocaleUpperCase("vi") === productLocationCode) ??
      slots.find((slot) =>
        stockLots.some(
          (lot) =>
            lot.conLai > 0 &&
            lot.maHH === row.product.trim() &&
            lot.viTri?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi"),
        ),
      );
    const preferredRack = preferredSlot?.maKe;
    const options = slots.map((slot) => {
      const code = slot.maViTriCode.toLocaleUpperCase("vi");
      const occupied = stockLots.filter(
        (lot) => lot.conLai > 0 && lot.viTri?.toLocaleUpperCase("vi") === code,
      );
      const occupiedQuantity = occupied.reduce((total, lot) => total + lot.conLai, 0);
      const selectedHere = Number(row.allocations[slot.maViTriCode] || 0);
      // Trừ cả lượng các dòng khác đang dự kiến cất vào ô để tránh phân bổ trùng sức chứa.
      const selectedByOtherRows = rows.reduce(
        (total, otherRow, otherIndex) =>
          total +
          (otherIndex === rowIndex ? 0 : Number(otherRow.allocations[slot.maViTriCode] || 0)),
        0,
      );
      const homeProduct = catalog.products.find(
        (product) => product.viTriKe?.toLocaleUpperCase("vi") === code,
      )?.maHH;
      const compatibleHome = !homeProduct || homeProduct === row.product.trim();
      const compatibleLots =
        occupied.length === 0 ||
        occupied.every((lot) => lot.maHH === row.product.trim() && lot.tinhTrang === row.condition);
      const productCategoryId = Number(
        row.categoryId ||
          catalog.products.find((product) => product.maHH === row.product.trim())?.maDM,
      );
      const compatibleCategory =
        !slot.danhMucChoPhep?.length || slot.danhMucChoPhep.includes(productCategoryId);
      const sameCategory = !!slot.danhMucChoPhep?.includes(productCategoryId);
      const conflictingPlannedRow = rows.some(
        (otherRow, otherIndex) =>
          otherIndex !== rowIndex &&
          Number(otherRow.allocations[slot.maViTriCode] || 0) > 0 &&
          (otherRow.product.trim() !== row.product.trim() || otherRow.condition !== row.condition),
      );
      const compatible =
        compatibleHome && compatibleLots && compatibleCategory && !conflictingPlannedRow;
      const available = Math.max(0, slot.sucChua - occupiedQuantity - selectedByOtherRows);
      return {
        slot,
        occupied,
        available,
        maxForRow: Math.max(0, available + selectedHere),
        sameCategory,
        sameProduct:
          occupied.length > 0 && occupied.every((lot) => lot.maHH === row.product.trim()),
        sameRack: !!preferredRack && slot.maKe === preferredRack,
        compatible,
      };
    });
    return options
      .filter(
        (option) =>
          (option.compatible && option.maxForRow > 0) ||
          Number(row.allocations[option.slot.maViTriCode] || 0) > 0,
      )
      .sort(
        (left, right) =>
          Number(right.sameCategory) - Number(left.sameCategory) ||
          Number(right.sameProduct) - Number(left.sameProduct) ||
          Number(right.sameRack) - Number(left.sameRack) ||
          left.slot.maViTriCode.localeCompare(right.slot.maViTriCode, "vi", { numeric: true }),
      );
  }

  // Chỉ cho sang bước xem lại khi phân bổ đủ số lượng và các ô vẫn phù hợp với dòng hàng.
  function allocationError(): string {
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      if (matchedProduct(row.product)?.trangThai === "Ngừng hoạt động") {
        return `Hàng hóa ${row.product} đã ngừng hoạt động. Hãy kích hoạt lại trước khi chọn vị trí.`;
      }
      const total = Object.values(row.allocations).reduce(
        (sum, value) => sum + Number(value || 0),
        0,
      );
      if (total > Number(row.qty)) {
        return `Số lượng phân bổ ở dòng ${index + 1} vượt quá ${row.qty} sản phẩm.`;
      }
      for (const [code, amount] of Object.entries(row.allocations)) {
        const quantity = Number(amount || 0);
        if (quantity <= 0) continue;
        const option = slotOptions(index).find((item) => item.slot.maViTriCode === code);
        if (!option || !option.compatible || quantity > option.maxForRow) {
          return `Vị trí ${code} không còn phù hợp hoặc không đủ sức chứa. Vui lòng chọn lại.`;
        }
      }
    }
    return "";
  }

  // Nút submit chuyển bước trước; chỉ gọi save ở bước cuối hoặc luồng không chọn vị trí.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlowError("");
    if (!needsLocationWorkflow) {
      const inactive = rows.find((row) => matchedProduct(row.product)?.trangThai === "Ngừng hoạt động");
      if (inactive) {
        setFlowError(`Hàng hóa ${inactive.product} đã ngừng hoạt động, không thể lập phiếu xuất.`);
        return;
      }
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

  // Ánh xạ form sang DTO nhập/xuất: chuyển số, đổi ngày trống thành null, bỏ phân bổ bằng 0.
  function buildRequest() {
    return {
      loai: kind,
      [inbound ? "ngayNhap" : "ngayXuat"]: date,
      ghiChu: note,
      maNCC: supplier ? Number(partner) : null,
      maKH: customer ? Number(partner) : null,
      khoDoiUng: kind === "Chuyển kho" ? warehouse : null,
      ...(!inbound && { nguoiNhanHang: recipient.trim(), diaChiGiao: address.trim() }),
      chiTiet: rows.map((row) =>
        inbound
          ? {
              maHH: row.product.trim(),
              tenHH: matchedProduct(row.product)?.tenHH ?? row.productName.trim(),
              donViTinh: matchedProduct(row.product)?.donViTinh ?? row.unit.trim(),
              maDM: matchedProduct(row.product)?.maDM ?? Number(row.categoryId),
              soLuongNhap: Number(row.qty),
              donGiaNhap: Number(row.price),
              maLo: row.lot.trim(),
              ngaySanXuat: row.manufactured || null,
              hanSuDung: row.expiry || null,
              tinhTrang: row.condition,
              phanBoViTri: Object.entries(row.allocations)
                .filter(([, quantity]) => Number(quantity) > 0)
                .map(([maViTriCode, quantity]) => ({ maViTriCode, soLuong: Number(quantity) })),
            }
          : {
              maHH: row.product,
              soLuongXuat: Number(row.qty),
              donGiaXuat: Number(row.price),
            },
      ),
    };
  }

  const partnerName = supplier
    ? catalog.suppliers.find((item) => String(item.maNCC) === partner)?.tenNCC
    : catalog.customers.find((item) => String(item.maKH) === partner)?.hoTen;
  return {
    inbound,
    catalog,
    doc,
    busy,
    close,
    kind,
    setKind,
    date,
    setDate,
    partner,
    setPartner,
    warehouse,
    setWarehouse,
    note,
    setNote,
    recipient,
    setRecipient,
    address,
    setAddress,
    rows,
    setRows,
    step,
    setStep,
    loadingLocations,
    flowError,
    setFlowError,
    scannerOpen,
    setScannerOpen,
    pendingScan,
    scanDateError,
    setPendingScan,
    expandedRacks,
    setExpandedRacks,
    customerCreateOpen,
    setCustomerCreateOpen,
    newCustomer,
    setNewCustomer,
    customerCreateError,
    setCustomerCreateError,
    savingCustomer,
    supplier,
    customer,
    legacyInboundKind,
    needsLocationWorkflow,
    change,
    addRow,
    matchedProduct,
    scannedCategory,
    createCustomer,
    handleScannedCode,
    confirmScannedCode,
    slotOptions,
    submit,
    partnerName,
  };
}

export type DocumentFormState = ReturnType<typeof useDocumentForm>;
