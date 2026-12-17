/**
 * Nội dung in phiếu xuất hoặc tem vận chuyển, hiển thị qua portal ra document.body.
 * Đọc phiếu, dòng hàng và printMode từ useDocumentPage.tsx; CSS in nằm trong styles.css.
 */
import { createPortal } from "react-dom";
import type { DocumentPageState } from "../../hooks/useDocumentPage";

// Phần giao diện được tách từ DocumentPage.tsx; dùng chung state với màn hình cha.
export default function DocumentPrint({ state }: { state: DocumentPageState }) {
  const { printMode, doc, partner } = state;
  return (
    <>
      {printMode &&
        doc &&
        createPortal(
          <article id="wms-print">
            <h1>
              Tem vận chuyển {doc.maPhieu || `#${doc.maPX}`}
            </h1>
            <p>
              {doc.ngayXuat} · {doc.loai || "Xuất bán"} · {partner(doc)}
            </p>
            {doc.nguoiNhanHang && <p>Người nhận · {doc.nguoiNhanHang}</p>}
            {doc.diaChiGiao && <p>Địa chỉ · {doc.diaChiGiao}</p>}
          </article>,
          document.body,
        )}
    </>
  );
}
