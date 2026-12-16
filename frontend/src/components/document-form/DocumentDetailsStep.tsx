/**
 * Bước nhập thông tin phiếu và dòng hàng: đối tác, ngày, ghi chú, mã/tên hàng, danh mục, giá, NSX/HSD.
 * Dùng chung state/handler của useDocumentForm.ts; hiển thị trường phù hợp với phiếu nhập hoặc xuất.
 */
import type { DocumentFormState } from "../../hooks/useDocumentForm";
import { outboundKinds } from "../../utils/documentForm";

// Phần giao diện được tách từ DocumentForm.tsx; dùng chung state với màn hình cha.
export default function DocumentDetailsStep({ state }: { state: DocumentFormState }) {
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
  return (
    <>
      {step === "details" && (
        <>
          <div className="form-grid">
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
              {supplier && (
                <label className="field">
                  Nhà cung cấp
                  <select
                    required
                    value={partner}
                    onChange={(event) => setPartner(event.target.value)}
                  >
                    <option value="">Chọn nhà cung cấp</option>
                    {catalog.suppliers
                      .filter((item) => item.trangThai === "Hoạt động")
                      .map((item) => (
                        <option key={item.maNCC} value={item.maNCC}>
                          {item.tenNCC}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {customer && (
                <div className="field">
                  <span>Khách hàng</span>
                  <div className="customer-select-row">
                    <select
                      required
                      aria-label="Khách hàng"
                      value={partner}
                      onChange={(event) => setPartner(event.target.value)}
                    >
                      <option value="">Chọn khách hàng</option>
                      {catalog.customers.map((item) => (
                        <option key={item.maKH} value={item.maKH}>
                          {item.hoTen}
                        </option>
                      ))}
                    </select>
                    {kind === "Xuất bán" && (
                      <button
                        type="button"
                        className="button button-secondary"
                        disabled={busy || savingCustomer}
                        onClick={() => {
                          setCustomerCreateError("");
                          setCustomerCreateOpen(true);
                        }}
                      >
                        + Thêm mới
                      </button>
                    )}
                  </div>
                </div>
              )}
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
                  {inbound ? "Kho chuyển đến" : "Kho nhận hàng"}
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
                <label className="field">
                  {inbound ? (supplier ? "Mã SKU nhà cung cấp" : "Mã hàng hóa") : "Hàng hóa"}
                  {inbound ? (
                    <input
                      required
                      maxLength={128}
                      autoComplete="off"
                      placeholder={supplier ? "Nhập mã SKU nhà cung cấp" : "Mã hàng hóa"}
                      value={row.product}
                      onChange={(event) => {
                        const code = event.target.value;
                        const existing = matchedProduct(row.product);
                        const match = matchedProduct(code);
                        change(index, {
                          product: code,
                          allocations: {},
                          ...(match
                            ? {
                                price: String(match.donGia),
                                productName: match.tenHH,
                                unit: match.donViTinh,
                                categoryId: String(match.maDM ?? ""),
                              }
                            : existing
                              ? { productName: "", unit: "", categoryId: "" }
                              : {}),
                        });
                      }}
                    />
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
                  {!inbound && row.unit && <small className="text-slate-500">{row.unit}</small>}
                </label>
                {inbound && (
                  <>
                    <label className="field">
                      Tên hàng hóa
                      <input
                        required
                        maxLength={100}
                        readOnly={!!matchedProduct(row.product)}
                        value={matchedProduct(row.product)?.tenHH ?? row.productName}
                        onChange={(event) => change(index, { productName: event.target.value })}
                      />
                    </label>
                    {!matchedProduct(row.product) && (
                      <>
                        <label className="field">
                          Đơn vị tính
                          <input
                            required
                            maxLength={20}
                            value={row.unit}
                            onChange={(event) => change(index, { unit: event.target.value })}
                          />
                        </label>
                      </>
                    )}
                    <label className="field">
                      Danh mục
                      <select
                        required={!matchedProduct(row.product)}
                        disabled={!!matchedProduct(row.product)}
                        value={
                          matchedProduct(row.product)?.maDM != null
                            ? String(matchedProduct(row.product)?.maDM)
                            : row.categoryId
                        }
                        onChange={(event) => change(index, { categoryId: event.target.value })}
                      >
                        <option value="">Chọn danh mục</option>
                        {catalog.categories.map((category) => (
                          <option key={category.maDM} value={category.maDM}>
                            {category.tenDM}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
                <label className="field">
                  {inbound ? "Số lượng" : "Số lượng yêu cầu"}
                  <input
                    type="number"
                    min={1}
                    step={1}
                    required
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
          <div className="wms-actions">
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
