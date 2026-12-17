/**
 * Chọn màn hình cần hiển thị theo PageId và vai trò do App.tsx truyền vào.
 * Mỗi màn hình nằm trong file riêng ở pages/; state và API của các trang lớn nằm trong hooks/.
 */
import CategoryPage from "./CategoryPage";
import AuditLogsPage from "./AuditLogsPage";
import DocumentPage from "./DocumentPage";
import ProfilePage from "./ProfilePage";
import type { PageId, Role } from "../types";
import AccountsPage from "./AccountsPage";
import Dashboard from "./DashboardPage";
import ReportsPage from "./ReportsPage";
import ManageInboundOutboundPage from "./ManageInboundOutboundPage";
import StoragePage from "./StoragePage";
import InventoryPage from "./InventoryPage";
import PartnersPage from "./PartnersPage";

interface WorkspaceProps {
  page: PageId;
  role: Role;
  employeeId: number;
  onNavigate: (page: PageId) => void;
}

// Chọn màn hình theo trang hiện tại; state và API của mỗi chức năng nằm trong hook tương ứng.
export default function Workspace({ page, role, employeeId, onNavigate }: WorkspaceProps) {
  if (page === "dashboard") return <Dashboard role={role} onNavigate={onNavigate} />;
  if (page === "profile") return <ProfilePage />;
  if (page === "reports") return <ReportsPage />;
  if (page === "manage-inout") return <ManageInboundOutboundPage />;
  if (page === "storage") return <StoragePage canManage={role === "manager" || role === "admin"} />;
  if (page === "accounts") return <AccountsPage currentEmployeeId={employeeId} />;
  if (page === "audit-logs" && role === "admin") return <AuditLogsPage />;
  if (page === "categories" && role !== "employee") return <CategoryPage />;
  if (page === "inbound" || page === "outbound")
    return <DocumentPage key={page} kind={page} employeeId={employeeId} />;
  if (page === "approve-inbound") return <DocumentPage key={page} kind="inbound" approval />;
  if (page === "approve-outbound") return <DocumentPage key={page} kind="outbound" approval />;
  if (page === "partners") return <PartnersPage />;
  return <InventoryPage role={role} />;
}
