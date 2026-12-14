/**
 * Màn hình duyệt chứng từ của quản lý với hai tab Duyệt nhập và Duyệt xuất.
 * Mỗi tab hiển thị DocumentPage.tsx với approval=true và kind tương ứng.
 */
import { useState } from "react";
import DocumentPage from "./DocumentPage";

export default function ManageInboundOutboundPage() {
  const [activeTab, setActiveTab] = useState<"inbound" | "outbound">("inbound");
  return (
    <section className="workspace-page">
      <div className="tabs inventory-tabs" role="tablist" aria-label="Loại phiếu cần duyệt">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "inbound"}
          className={activeTab === "inbound" ? "tab-active" : ""}
          onClick={() => setActiveTab("inbound")}
        >
          Duyệt nhập
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "outbound"}
          className={activeTab === "outbound" ? "tab-active" : ""}
          onClick={() => setActiveTab("outbound")}
        >
          Duyệt xuất
        </button>
      </div>
      {activeTab === "inbound" ? (
        <DocumentPage key="approve-inbound" kind="inbound" approval />
      ) : (
        <DocumentPage key="approve-outbound" kind="outbound" approval />
      )}
    </section>
  );
}
