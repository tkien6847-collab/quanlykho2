/**
 * Nội dung in phiếu xuất hoặc tem vận chuyển, hiển thị qua portal ra document.body.
 * Đọc phiếu, dòng hàng và printMode từ useDocumentPage.tsx; CSS in nằm trong styles.css.
 */
import { createPortal } from "react-dom";
import type { DocumentPageState } from "../../hooks/useDocumentPage";
import { money } from "../../hooks/useDocumentPage";

// Phần giao diện được tách từ DocumentPage.tsx; dùng chung state với màn hình cha.
export default function DocumentPrint({ state }: { state: DocumentPageState }) {
  const { printMode, doc, product, partner, lineTable, picks } = state;
  return (
    <>
      {printMode &&
        doc &&
        createPortal(
          <article id="wms-print">
            <h1>
              {printMode === "tem" ? "Tem vận chuyển" : "Phiếu xuất kho"} {doc.maPhieu || `#${doc.maPX}`}
            </h1>
            <p>
              {doc.ngayXuat} · {doc.loai || "Xuất bán"} · {partner(doc)}
            </p>
            {doc.nguoiNhanHang && <p>Người nhận · {doc.nguoiNhanHang}</p>}
            {doc.diaChiGiao && <p>Địa chỉ · {doc.diaChiGiao}</p>}
            {printMode === "phiếu" && (
              <>
                {lineTable}
                <p>Tổng tiền · {money(doc.tongTien)} đồng</p>
                {picks.map((p) => (
                  <p key={p.id}>
                    {product(p.maHH)} · Lô {p.maLo} · {p.viTri} · Thực xuất {p.thucLay}
                  </p>
                ))}
                <p>
                  Người lập · {doc.tenNguoiLap || "Chưa có tên"} (NV #{doc.soNguoiLap ?? doc.maNV})　 Người duyệt · {doc.nguoiDuyet || "—"}
                </p>
              </>
            )}
          </article>,
          document.body,
        )}
    </>
  );
}
