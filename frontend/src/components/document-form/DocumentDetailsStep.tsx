/**
 * Bước nhập thông tin phiếu và dòng hàng: đối tác, ngày, ghi chú, mã/tên hàng, danh mục, giá, NSX/HSD.
 * Dùng chung state/handler của useDocumentForm.ts; hiển thị trường phù hợp với phiếu nhập hoặc xuất.
 */
import type { DocumentFormState } from "../../hooks/useDocumentForm";
import { outboundKinds } from "../../utils/documentForm";
import { useState } from "react";

// Phần giao diện được tách từ DocumentForm.tsx; dùng chung state với màn hình cha.
export default function DocumentDetailsStep({ state }: { state: DocumentFormState }) {
  const [customerQuery, setCustomerQuery] = useState("");
  const {
    inbound,
    catalog,
    busy,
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
    loadingLocations,
    setScannerOpen,
    setFlowError,
    setCustomerCreateOpen,
    setCustomerCreateError,
    savingCustomer,
    supplier,
    customer,
    legacyInboundKind,
    needsLocationWorkflow,
    change,
    addRow,
    matchedProduct,
  } = state;
  const normalizedCustomerQuery = customerQuery.trim().toLocaleLowerCase("vi");
  const visibleCustomers = catalog.customers.filter((item) =>
    String(item.maKH) === partner ||
    !normalizedCustomerQuery ||
    [item.hoTen, String(item.maKH), item.soDienThoai ?? ""]
      .some((value) => value.toLocaleLowerCase("vi").includes(normalizedCustomerQuery)),
  );
  return (
    <>
      {step === "details" && (
        <>
          <div className="document-section-heading"><h3>Thông tin phiếu {inbound ? "nhập" : "xuất"}</h3><p>Nghiệp vụ và ngày chứng từ</p></div>
          <div className="form-grid document-receipt-meta">
            <div className="grid content-start gap-3">
              <label className="field">
                Nghiệp vụ
                {legacyInboundKind ? (
                  <input readOnly value={kind} />
                ) : (
                  <select
                    value={kind}
                    onChange={(event) => {
                      setKind(event.target.value);
                      setPartner("");
                    }}
                  >
                    {(inbound
                      ? [
                          { value: "Nhà cung cấp", label: "Nhập hàng" },
                          { value: "Khách trả", label: "Trả hàng" },
                          { value: "Chuyển kho", label: "Nhận từ kho nội bộ" },
                        ]
                      : outboundKinds.map((value) => ({ value, label: value }))
                    ).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            </div>
            <div className="grid content-start gap-3">
              <label className="field">
                Ngày chứng từ
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
              {kind === "Chuyển kho" && (
                <label className="field">
                  {inbound ? "Địa chỉ kho nội bộ" : "Kho nhận hàng"}
                  <input
                    required
                    value={warehouse}
                    maxLength={100}
                    onChange={(event) => setWarehouse(event.target.value)}
                  />
                </label>
              )}
              <label className="field">
                Ghi chú
                <input
                  maxLength={200}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
            </div>
            {!inbound && kind !== "Xuất hủy" && (
              <>
                <label className="field">
                  Người nhận trên tem (nếu cần)
                  <input
                    maxLength={100}
                    value={recipient}
                    onChange={(event) => setRecipient(event.target.value)}
                  />
                </label>
                <label className="field">
                  Địa chỉ giao hàng
                  <input
                    maxLength={200}
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </label>
              </>
            )}
          </div>
          {(supplier || customer) && (
            <section className="document-partner-section" aria-label={supplier ? "Thông tin nhà cung cấp" : "Thông tin khách hàng"}>
              <div className="document-section-heading">
                <h3>{supplier ? "Thông tin nhà cung cấp" : "Thông tin khách hàng"}</h3>
                <p>{supplier ? "Chọn nhà cung cấp" : "Tìm và chọn khách hàng"}</p>
              </div>
              {supplier ? (
                <label className="field">
                  Nhà cung cấp
                  <select required value={partner} onChange={(event) => setPartner(event.target.value)}>
                    <option value="">Chọn nhà cung cấp</option>
                    {catalog.suppliers.filter((item) => item.trangThai === "Hoạt động").map((item) => (
                      <option key={item.maNCC} value={item.maNCC}>{item.tenNCC}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="document-customer-picker">
                  <div className="document-customer-toolbar">
                    <span>Khách hàng *</span>
                    <button type="button" className="button button-secondary" disabled={busy || savingCustomer}
                      onClick={() => { setCustomerCreateError(""); setCustomerCreateOpen(true); }}>
                      + Thêm khách hàng
                    </button>
                  </div>
                  <label className="field">
                    <span className="sr-only">Tìm khách hàng</span>
                    <input type="search" value={customerQuery} placeholder="Tìm theo tên, mã khách hàng hoặc số điện thoại"
                      onChange={(event) => setCustomerQuery(event.target.value)} />
                  </label>
                  <div className="document-customer-list" role="radiogroup" aria-label="Chọn khách hàng">
                    {visibleCustomers.map((item) => (
                      <label className={`document-customer-card${partner === String(item.maKH) ? " is-selected" : ""}`} key={item.maKH}>
                        <input type="radio" name="document-customer" required checked={partner === String(item.maKH)}
                          value={item.maKH} onChange={() => setPartner(String(item.maKH))} />
                        <span className="document-customer-avatar" aria-hidden="true">{item.hoTen.charAt(0).toLocaleUpperCase("vi")}</span>
                        <span className="document-customer-info"><strong>{item.hoTen}</strong>
                          <small>KH{String(item.maKH).padStart(3, "0")}{item.soDienThoai ? ` · ${item.soDienThoai}` : ""}</small>
                        </span>
                        <span className="document-customer-chevron" aria-hidden="true">›</span>
                      </label>
                    ))}
                    {visibleCustomers.length === 0 && <p className="document-customer-empty">Không tìm thấy khách hàng.</p>}
                  </div>
                </div>
              )}
            </section>
          )}
          <div className="document-section-heading document-items-heading">
            <div><h3>Danh sách hàng hóa</h3><p>{rows.length} dòng hàng</p></div>
            <button type="button" className="button button-secondary" disabled={busy || loadingLocations}
              onClick={() => { setFlowError(""); setScannerOpen(true); }}>Quét QR</button>
          </div>
          {rows.map((row, index) => (
            <div className="line-item-entry" key={index}>
              <div className="line-item-title">
                <strong>Dòng hàng {index + 1}</strong>
                {rows.length > 1 && (
                  <button
                    type="button"
                    className="text-button text-danger"
                    onClick={() =>
                      setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))
                    }
                  >
                    Xóa dòng
                  </button>
                )}
              </div>
              <div className="form-grid">
                {inbound && row.supplierSku && (
                  <label className="field">
                    Mã SKU nhà cung cấp
                    <input readOnly value={row.supplierSku} />
                  </label>
                )}
                <label className={inbound ? "field document-product-field" : "field"}>
                  Hàng hóa
                  {inbound ? (
                    <select
                      required
                      value={row.product}
                      onChange={(event) => {
                        const code = event.target.value;
                        const match = matchedProduct(code);
                        if (
                          match &&
                          !catalog.categories.some((category) => category.maDM === match.maDM)
                        ) {
                          setFlowError(
                            `Danh mục "${match.tenDM || `#${match.maDM}`}" đã ngừng hoạt động, không thể nhập hàng.`,
                          );
                          return;
                        }
                        setFlowError("");
                        change(index, {
                          product: code,
                          supplierSku: undefined,
                          allocations: {},
                          price: String(match?.donGia ?? 0),
                          productName: match?.tenHH ?? "",
                          unit: match?.donViTinh ?? "",
                          categoryId: String(match?.maDM ?? ""),
                        });
                      }}
                    >
                      <option value="">Chọn hàng hóa</option>
                      {catalog.products
                        .filter(
                          (item) =>
                            item.maHH === row.product ||
                            catalog.categories.some((category) => category.maDM === item.maDM),
                        )
                        .map((item) => (
                          <option
                            key={item.maHH}
                            value={item.maHH}
                            disabled={!catalog.categories.some((category) => category.maDM === item.maDM)}
                          >
                            {item.tenHH} · #{item.maHH}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <select
                      required
                      value={row.product}
                      onChange={(event) => {
                        const code = event.target.value;
                        const item = catalog.products.find((product) => product.maHH === code);
                        change(index, {
                          product: code,
                          price: String(item?.donGia ?? 0),
                          productName: item?.tenHH ?? "",
                          unit: item?.donViTinh ?? "",
                        });
                      }}
                    >
                      <option value="">Chọn hàng hóa</option>
                      {catalog.products.map((item) => (
                        <option key={item.maHH} value={item.maHH}>
                          {item.tenHH} · #{item.maHH}
                        </option>
                      ))}
                    </select>
                  )}
                  {row.unit && <small className="text-slate-500">{row.unit}</small>}
                </label>
                {inbound && (
                  <label className="field">
                    Danh mục
                    <input
                      type="text"
                      readOnly
                      value={matchedProduct(row.product)?.tenDM || ""}
                      placeholder="Tự điền theo hàng hóa"
                    />
                  </label>
                )}
                <label className="field">
                  {inbound ? "Số lượng" : "Số lượng yêu cầu"}
                  <input
                    type="number"
                    min={1}
                    step={1}
                    required
                    placeholder={inbound ? "_" : undefined}
                    value={row.qty}
                    onChange={(event) => change(index, { qty: event.target.value })}
                  />
                </label>
                <label className="field">
                  Đơn giá (đồng)
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={row.price}
                    onChange={(event) => change(index, { price: event.target.value })}
                  />
                </label>
                {inbound && (
                  <>
                    <label className="field">
                      Mã lô
                      <input
                        required
                        maxLength={60}
                        placeholder="LO-01"
                        value={row.lot}
                        onChange={(event) => change(index, { lot: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      Ngày sản xuất (nếu có)
                      <input
                        type="date"
                        max={date}
                        value={row.manufactured}
                        onChange={(event) => change(index, { manufactured: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      Hạn sử dụng (nếu có)
                      <input
                        type="date"
                        min={row.manufactured || undefined}
                        value={row.expiry}
                        onChange={(event) => change(index, { expiry: event.target.value })}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          ))}
          <div className="document-section-heading document-actions-heading"><h3>Thao tác</h3></div>
          <div className="wms-actions document-entry-actions">
            <button type="button" className="button button-secondary" onClick={addRow}>
              + Thêm dòng hàng
            </button>
            <button type="submit" className="button button-primary" disabled={loadingLocations}>
              {needsLocationWorkflow
                ? loadingLocations
                  ? "Đang tải vị trí..."
                  : "Chọn vị trí"
                : inbound
                  ? "Lập phiếu nhập"
                  : "Lập phiếu xuất"}
            </button>
          </div>
        </>
      )}
    </>
  );
}
