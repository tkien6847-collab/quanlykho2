/**
 * Popup thêm khách hàng ngay trong quá trình lập phiếu, hiển thị bằng portal ra document.body.
 * Dùng state/handler từ useDocumentForm.ts; tạo thành công thì chọn khách mới cho phiếu.
 */
import { createPortal } from "react-dom";
import type { DocumentFormState } from "../../hooks/useDocumentForm";

// Phần giao diện được tách từ DocumentForm.tsx; dùng chung state với màn hình cha.
export default function CreateCustomerDialog({ state }: { state: DocumentFormState }) {
  const {
    customerCreateOpen,
    setCustomerCreateOpen,
    newCustomer,
    setNewCustomer,
    customerCreateError,
    savingCustomer,
    createCustomer,
  } = state;
  return (
    <>
      {customerCreateOpen &&
        createPortal(
          <div
            className="modal-backdrop customer-create-backdrop"
            onMouseDown={(event) => {
              if (!savingCustomer && event.target === event.currentTarget)
                setCustomerCreateOpen(false);
            }}
          >
            <section
              className="details-modal customer-create-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="customer-create-title"
            >
              <div className="panel-heading">
                <h2 id="customer-create-title">Thêm khách hàng mới</h2>
                <button
                  type="button"
                  className="text-button"
                  disabled={savingCustomer}
                  onClick={() => setCustomerCreateOpen(false)}
                >
                  Đóng
                </button>
              </div>
              {customerCreateError && (
                <div className="alert alert-error" role="alert">
                  {customerCreateError}
                </div>
              )}
              <form
                className="form-stack"
                autoComplete="off"
                onSubmit={(event) => {
                  event.stopPropagation();
                  void createCustomer(event);
                }}
              >
                <label className="field">
                  <span>Họ tên *</span>
                  <input
                    required
                    maxLength={30}
                    value={newCustomer.hoTen}
                    onChange={(event) =>
                      setNewCustomer((current) => ({ ...current, hoTen: event.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Số điện thoại *</span>
                  <input
                    required
                    type="tel"
                    maxLength={20}
                    value={newCustomer.soDienThoai}
                    onChange={(event) =>
                      setNewCustomer((current) => ({ ...current, soDienThoai: event.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Email *</span>
                  <input
                    required
                    type="email"
                    maxLength={100}
                    value={newCustomer.email}
                    onChange={(event) =>
                      setNewCustomer((current) => ({ ...current, email: event.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Địa chỉ *</span>
                  <input
                    required
                    maxLength={200}
                    value={newCustomer.diaChi}
                    onChange={(event) =>
                      setNewCustomer((current) => ({ ...current, diaChi: event.target.value }))
                    }
                  />
                </label>
                <button type="submit" className="button button-primary" disabled={savingCustomer}>
                  {savingCustomer ? "Đang lưu..." : "Thêm khách hàng"}
                </button>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
