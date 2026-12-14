/**
 * Popup nhập tài khoản từ Excel: hướng dẫn cột dữ liệu, chọn file và hiển thị lỗi nhập.
 * Dùng state và handler importExcel của hooks/useAccountsPage.ts, do AccountsPage.tsx truyền xuống.
 */
import type { AccountsPageState } from "../../hooks/useAccountsPage";

// Phần giao diện được tách từ AccountsPage.tsx; dùng chung state với màn hình cha.
export default function AccountExcelDialog({ state }: { state: AccountsPageState }) {
  const {
    excelOpen,
    setExcelOpen,
    excelFile,
    setExcelFile,
    excelError,
    uploadingExcel,
    importExcel,
  } = state;
  return (
    <>
      {excelOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (!uploadingExcel && event.target === event.currentTarget) setExcelOpen(false);
          }}
        >
          <section
            className="details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-excel-title"
          >
            <div className="panel-heading">
              <h2 id="account-excel-title">Tạo tài khoản từ Excel</h2>
              <button
                type="button"
                className="text-button"
                disabled={uploadingExcel}
                onClick={() => setExcelOpen(false)}
              >
                Đóng
              </button>
            </div>
            <p>Mẫu file Excel: một sheet, dòng đầu gồm đúng 5 cột theo thứ tự:</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Họ tên</th>
                    <th>Tên đăng nhập</th>
                    <th>Email</th>
                    <th>Số điện thoại</th>
                    <th>Vai trò</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Nguyễn Văn A</td>
                    <td>nguyenvana</td>
                    <td>a@example.com</td>
                    <td>0912345678</td>
                    <td>Nhân viên</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Vai trò: Nhân viên hoặc Quản lý. Định dạng cột Số điện thoại là Text để giữ số 0 đầu.
              Chỉ nhận .xlsx, tối đa 50 MB.
            </p>
            {excelError && (
              <div className="alert alert-error" role="alert">
                {excelError}
              </div>
            )}
            <form className="form-stack" onSubmit={(event) => void importExcel(event)}>
              <label className="field">
                <span>Chọn file Excel *</span>
                <input
                  type="file"
                  accept=".xlsx"
                  required
                  onChange={(event) => setExcelFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <button
                type="submit"
                className="button button-primary"
                disabled={!excelFile || uploadingExcel}
              >
                {uploadingExcel ? "Đang nhập..." : "Tạo tài khoản từ file"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
