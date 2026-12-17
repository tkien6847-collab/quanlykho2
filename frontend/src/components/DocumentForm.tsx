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
  error,
  creatorName,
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
        {!!(error || flowError) && (
          <p className="alert alert-error document-form-error" role="alert">{error || flowError}</p>
        )}
        {step === "details" && (
          <details className="mb-4 text-xs text-slate-500">
            <summary className="cursor-pointer">Định dạng QR hỗ trợ</summary>
            <p>
              QR nhà cung cấp cần mã SKU và có thể có số lượng trong JSON. Nếu QR thiếu số lượng,
              hãy nhập số lượng trên dòng hàng. Có thể nhập NSX và HSD bằng tay nếu sản phẩm có các ngày này.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-50 p-2 text-xs">{`{"maSku":"SKU-001"}`}</pre>
            <p className="mb-0">
              Khi nhập hàng, quét mã SKU để hệ thống tự tìm nhà cung cấp và mã hàng kho đã liên kết.
            </p>
            <p className="mb-0">
              Phiếu xuất nhận mã hàng kho hoặc SKU đã ánh xạ, cùng các trường maKH, soLuongXuat và donGiaXuat nếu có.
              Quét nhiều QR để thêm hoặc cộng dồn số lượng.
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

          <DocumentReviewStep state={state} creatorName={creatorName} />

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
                  {doc ? "Lưu thay đổi" : "Gửi duyệt"}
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
