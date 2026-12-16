/**
 * Điều phối form lập/sửa phiếu nhập hoặc xuất: thông tin phiếu, chọn vị trí và xem lại.
 * State/handler nằm trong hooks/useDocumentForm.ts; các bước và popup nằm trong document-form/.
 * Nhận callback save từ DocumentPage.tsx để gửi dữ liệu phiếu lên backend.
 */
import QRScanner from "./QRScanner";
import useDocumentForm from "../hooks/useDocumentForm";
import type { DocumentFormProps } from "./document-form/types";
import CreateCustomerDialog from "./document-form/CreateCustomerDialog";
import DocumentReviewStep from "./document-form/DocumentReviewStep";
import DocumentLocationsStep from "./document-form/DocumentLocationsStep";
import DocumentDetailsStep from "./document-form/DocumentDetailsStep";
import ScannedProductDialog from "./document-form/ScannedProductDialog";

export type { Catalog, DetailLine } from "./document-form/types";

export default function DocumentForm({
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
  const state = useDocumentForm({
    inbound,
    catalog,
    doc,
    lines,
    initialLine,
    busy,
    save,
    close,
    onCustomerCreated,
  });
  const {
    step,
    setStep,
    loadingLocations,
    flowError,
    setFlowError,
    scannerOpen,
    setScannerOpen,
    needsLocationWorkflow,
    handleScannedCode,
    submit,
  } = state;
  return (
    <>
      <form className="panel form-panel document-form" onSubmit={(event) => void submit(event)}>
        <div className="panel-heading">
          <h2 id="document-form-title">
            {doc ? "Điều chỉnh phiếu" : inbound ? "Lập phiếu nhập" : "Yêu cầu xuất hàng"}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {step === "details" && (
              <button
                type="button"
                className="button button-secondary"
                disabled={busy || loadingLocations}
                onClick={() => setScannerOpen(true)}
              >
                Quét QR
              </button>
            )}
            <button
              type="button"
              className="text-button"
              disabled={busy || loadingLocations}
              onClick={close}
            >
              Đóng
            </button>
          </div>
        </div>
        {step === "details" && (
          <details className="mb-4 text-xs text-slate-500">
            <summary className="cursor-pointer">Định dạng QR hỗ trợ</summary>
            <p>
              Mỗi QR nên chứa một mặt hàng ở dạng JSON. Danh mục có thể lấy từ mã hàng đã có hoặc
              trường tenDM trong QR; mã lô tự tăng khi thêm dòng.
              NSX/HSD nhận các trường ngaySanXuat/hanSuDung hoặc NSX/HSD, theo dạng YYYY-MM-DD hoặc DD/MM/YYYY.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-50 p-2 text-xs">{`{"maHH":"900003","tenHH":"Dây đai PP","tenDM":"Thiết bị đóng gói","soLuongNhap":10,"donGiaNhap":125000,"ngaySanXuat":"2026-08-20","hanSuDung":"2028-08-20"}`}</pre>
            <p className="mb-0">
              Khi nhập từ nhà cung cấp, hãy chọn nhà cung cấp trước. QR có thể chứa maSku của họ;
              hệ thống sẽ tra mã hàng kho đã liên kết.
            </p>
            <p className="mb-0">
              Phiếu xuất dùng maKH, maHH, soLuongXuat và donGiaXuat. Quét nhiều QR để thêm hoặc cộng
              dồn số lượng.
            </p>
          </details>
        )}
        {scannerOpen && (
          <QRScanner onDetected={handleScannedCode} onClose={() => setScannerOpen(false)} />
        )}
        <ScannedProductDialog state={state} />
        {needsLocationWorkflow && (
          <div className="mb-5 flex flex-wrap gap-2 text-sm" aria-label="Các bước lập phiếu nhập">
            {(["details", "locations", "review"] as const).map((current, index) => (
              <span
                key={current}
                className={`rounded-full px-3 py-1 ${step === current ? "bg-indigo-100 font-semibold text-indigo-800" : "bg-slate-100 text-slate-600"}`}
              >
                {index + 1}. {["Thông tin phiếu", "Chọn vị trí", "Xem lại"][index]}
              </span>
            ))}
          </div>
        )}
        <fieldset disabled={busy || loadingLocations} className="wms-fields">
          <DocumentDetailsStep state={state} />

          <DocumentLocationsStep state={state} />

          <DocumentReviewStep state={state} />

          {!!flowError && (
            <p className="alert alert-error mt-4" role="alert">
              {flowError}
            </p>
          )}
          {needsLocationWorkflow && step !== "details" && (
            <div className="wms-actions mt-5">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setFlowError("");
                  setStep(step === "review" ? "locations" : "details");
                }}
              >
                Quay lại
              </button>
              {step === "locations" ? (
                <button type="submit" className="button button-primary">
                  Tiếp tục xem lại
                </button>
              ) : (
                <button type="submit" className="button button-primary">
                  Tạo phiếu nhập
                </button>
              )}
            </div>
          )}
        </fieldset>
      </form>
      <CreateCustomerDialog state={state} />
    </>
  );
}
