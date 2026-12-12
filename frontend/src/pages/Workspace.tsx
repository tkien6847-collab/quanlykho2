import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { apiRequest } from "../services/api";
import CategoryPage from "./CategoryPage";
import AuditLogsPage from "./AuditLogsPage";
import DirectoryList, { type DirectoryConfig } from "../components/DirectoryList";
import QRScanner from "../components/QRScanner";
import DocumentPage from "./DocumentPage";
import ProfilePage from "./ProfilePage";
import { normalizeSearch } from "../utils/search";
import type {
  Account,
  CategoryOption,
  Customer,
  StockLot,
  PageId,
  Product,
  Role,
  Supplier,
  WarehouseReport,
  ReportFilterResult,
  ReportChart,
  TopOutboundReport,
  InventoryValueReport,
  Category,
  StorageSlot,
  StorageRack,
} from "../types";

interface WorkspaceProps {
  page: PageId;
  role: Role;
  employeeId: number;
  onNavigate: (page: PageId) => void;
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">▤</span>
      <strong>Chưa có dữ liệu</strong>
      <p>{message}</p>
    </div>
  );
}

const emptyNewAccount = { hoTen: "", tenDangNhap: "", email: "", soDienThoai: "", vaiTro: "" };
const accountsPerPage = 7;
type AccountRoleFilter = "all" | "admin" | "manager" | "employee";

function matchesAccountRoleFilter(roleName: string, filter: AccountRoleFilter) {
  if (filter === "all") return true;
  const role = normalizeSearch(roleName);
  if (filter === "admin") return role.includes("admin") || role.includes("quan tri");
  if (filter === "manager") return role.includes("manager") || role.includes("quan ly");
  return role.includes("nhan vien") || role.includes("employee");
}

function accountRoleBadgeClass(roleName: string) {
  const role = normalizeSearch(roleName);
  if (role.includes("admin") || role.includes("quan tri")) return "account-role-admin";
  if (role.includes("manager") || role.includes("quan ly")) return "account-role-manager";
  return "account-role-employee";
}

function AccountsPage() {
  const [accounts,setAccounts]=useState<Account[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
  const [query,setQuery]=useState(""); const [page,setPage]=useState(1); const [roleValues,setRoleValues]=useState<Record<number,string>>({});
  const [roleFilter, setRoleFilter] = useState<AccountRoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [roles, setRoles] = useState<{maVaiTro: number; tenVaiTro: string}[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [newAccount, setNewAccount] = useState(emptyNewAccount);
  const [accountError, setAccountError] = useState("");
  const [saving, setSaving] = useState(false);
  const [excelOpen, setExcelOpen] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelError, setExcelError] = useState("");
  const [uploadingExcel, setUploadingExcel] = useState(false);

  const importExcel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!excelFile) return;
    if (excelFile.size > 50 * 1024 * 1024) {
      setExcelError("File Excel không được vượt quá 50 MB.");
      return;
    }
    setUploadingExcel(true);
    setExcelError("");
    try {
      const form = new FormData();
      form.append("file", excelFile);
      const result = await apiRequest<{ created: number }>("/api/tai-khoan/import-excel", { method: "POST", body: form });
      setExcelOpen(false);
      setExcelFile(null);
      setNotice(`Đã tạo ${result.created} tài khoản và gửi mật khẩu qua email.`);
      await load();
    } catch (cause) {
      setExcelError(cause instanceof Error ? cause.message : "Không nhập được tài khoản từ Excel.");
    } finally {
      setUploadingExcel(false);
    }
  };
  const openAccountForm = () => {
    setNewAccount(emptyNewAccount);
    setAccountError("");
    setAccountOpen(true);
  };

  const closeAccountForm = () => {
    setAccountOpen(false);
    setNewAccount(emptyNewAccount);
    setAccountError("");
  };
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, choices] = await Promise.all([apiRequest<Account[]>("/api/tai-khoan"),
        apiRequest<typeof roles>("/api/tai-khoan/vai-tro")]);
      setRoles(choices);
      setAccounts(list.sort((first, second) => second.maTK - first.maTK));
      setRoleValues(Object.fromEntries(list.map((account) => [
        account.maTK,
        choices.some((choice) => choice.maVaiTro === account.maVaiTro) ? String(account.maVaiTro) : "",
      ])));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải danh sách tài khoản.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(()=>{void load();},[load]);
  const searchTerm = normalizeSearch(query);
  const filtered = accounts.filter((account) =>
    [account.hoTen, account.tenDangNhap].some((value) => value && normalizeSearch(value).includes(searchTerm))
      && matchesAccountRoleFilter(account.tenVaiTro, roleFilter)
      && (!statusFilter || account.trangThai === statusFilter),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / accountsPerPage));
  const currentPage = Math.min(page, pages);
  const firstRow = (currentPage - 1) * accountsPerPage;
  const rows = filtered.slice(firstRow, firstRow + accountsPerPage);
  const saveRole=async(a:Account)=>{const selectedRole=Number(roleValues[a.maTK]);if(!roles.some((role)=>role.maVaiTro===selectedRole))return;try{await apiRequest('/api/tai-khoan/'+a.maTK+'/vai-tro',{method:'PATCH',body:JSON.stringify({maVaiTro:selectedRole})});setNotice('Đã cập nhật vai trò.');await load();}catch(e){setError(e instanceof Error?e.message:'Không cập nhật được vai trò.');}};
  const toggle=async(a:Account)=>{const trangThai=a.trangThai==='Hoạt động'?'Ngừng hoạt động':'Hoạt động';setError("");setNotice("");try{const updated=await apiRequest<Account>('/api/tai-khoan/'+a.maTK+'/trang-thai',{method:'PATCH',body:JSON.stringify({trangThai})});setAccounts(current=>current.map(item=>item.maTK===updated.maTK?updated:item));setNotice('Đã cập nhật trạng thái tài khoản.');}catch(e){setError(e instanceof Error?e.message:'Không cập nhật được trạng thái.');}};
  const createAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountError("");
    setSaving(true);
    try {
      await apiRequest("/api/tai-khoan", { method: "POST", body: JSON.stringify(newAccount) });
      const selectedRole = newAccount.vaiTro;
      closeAccountForm();
      setNotice(`Đã tạo tài khoản ${selectedRole.toLocaleLowerCase("vi")} và gửi mật khẩu qua email.`);
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Không tạo được tài khoản.";
      setAccountError(message === "Tên đăng nhập và mật khẩu là bắt buộc."
        ? "Backend đang chạy phiên bản cũ. Vui lòng khởi động lại backend rồi thử lại."
        : message);
    } finally {
      setSaving(false);
    }
  };
  return <section className="workspace-page">{(error||notice)&&<div className={`alert ${error?'alert-error':'alert-success'}`}>{error||notice}</div>}
    <section className="panel data-panel account-list-panel"><div className="account-toolbar"><h2>Danh sách tài khoản</h2><div className="account-tools"><label className="account-search"><span>⌕</span><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Tìm theo tên" /></label><select className="account-filter-select" aria-label="Lọc tài khoản theo trạng thái" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option><option value="Hoạt động">Hoạt động</option><option value="Ngừng hoạt động">Ngừng hoạt động</option></select><button type="button" className="button button-primary" onClick={() => { setExcelError(""); setExcelOpen(true); }}>Upload file Excel</button><button type="button" className="button button-primary" onClick={openAccountForm}>+ Tạo tài khoản</button></div></div>
    <div className="account-role-filters" role="group" aria-label="Lọc tài khoản theo vai trò">
      {([
        ["all", "Tất cả"],
        ["admin", "Admin"],
        ["manager", "Quản lý"],
        ["employee", "Nhân viên"],
      ] as const).map(([value, label]) => (
        <button
          key={value}
          type="button"
          className={`account-role-filter${roleFilter === value ? " account-role-filter-active" : ""}`}
          aria-pressed={roleFilter === value}
          onClick={() => { setRoleFilter(value); setPage(1); }}
        >
          {label}
        </button>
      ))}
    </div>
    {loading ? <div className="loading-state">Đang tải...</div> : (
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">STT</th><th>Họ tên</th><th>Vai trò</th><th>Super Admin</th><th>Thông tin liên lạc</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            {rows.map((account, index) => (
              <tr key={account.maTK}>
                <td>{firstRow + index + 1}</td>
                <td>{account.hoTen}</td>
                <td>
                  <div className="account-role-control">
                    <span className={`account-role-badge ${accountRoleBadgeClass(account.tenVaiTro)}`}>{account.tenVaiTro}</span>
                    <select
                      value={roleValues[account.maTK] ?? ""}
                      onChange={(event) => {
                        const role = event.target.value;
                        setRoleValues((current) => ({ ...current, [account.maTK]: role }));
                      }}
                    >
                      {!roleValues[account.maTK] && <option value="">Chọn vai trò</option>}
                      {roles.map(choice => <option key={choice.maVaiTro} value={choice.maVaiTro}>{choice.tenVaiTro}</option>)}
                    </select>
                    <button className="button button-secondary account-action-button" disabled={!roleValues[account.maTK]} onClick={() => void saveRole(account)}>Lưu</button>
                  </div>
                </td>
                <td>{account.superAdmin ? "Có" : "Không"}</td>
                <td><div>SĐT: {account.soDienThoai || "—"}</div><div>Email: {account.email || "—"}</div></td>
                <td><span className={account.trangThai === "Hoạt động" ? "status-active" : "status-inactive"}>{account.trangThai}</span></td>
                <td>
                  <span title={account.trangThai === "Hoạt động" && matchesAccountRoleFilter(account.tenVaiTro, "admin")
                    ? "Đổi vai trò admin trước khi ngừng hoạt động tài khoản." : undefined}>
                    <button
                      className="button button-secondary account-action-button"
                      disabled={account.trangThai === "Hoạt động" && matchesAccountRoleFilter(account.tenVaiTro, "admin")}
                      onClick={() => void toggle(account)}
                    >
                      {account.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Kích hoạt"}
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div className="loading-state">Không tìm thấy tài khoản phù hợp.</div>}
      </div>
    )}
    <div className="pagination">
      <span>Trang {currentPage}/{pages} · {filtered.length} tài khoản</span>
      <button className="button button-secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Trước</button>
      <button className="button button-secondary" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Sau</button>
    </div></section>
    {excelOpen && (
      <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
        if (!uploadingExcel && event.target === event.currentTarget) setExcelOpen(false);
      }}>
        <section className="details-modal" role="dialog" aria-modal="true" aria-labelledby="account-excel-title">
          <div className="panel-heading"><h2 id="account-excel-title">Tạo tài khoản từ Excel</h2>
            <button type="button" className="text-button" disabled={uploadingExcel} onClick={() => setExcelOpen(false)}>Đóng</button></div>
          <p>Mẫu file Excel: một sheet, dòng đầu gồm đúng 5 cột theo thứ tự:</p>
          <div className="table-wrap"><table><thead><tr><th>Họ tên</th><th>Tên đăng nhập</th><th>Email</th><th>Số điện thoại</th><th>Vai trò</th></tr></thead>
            <tbody><tr><td>Nguyễn Văn A</td><td>nguyenvana</td><td>a@example.com</td><td>0912345678</td><td>Nhân viên</td></tr></tbody></table></div>
          <p>Vai trò: Nhân viên hoặc Quản lý. Định dạng cột Số điện thoại là Text để giữ số 0 đầu. Chỉ nhận .xlsx, tối đa 50 MB.</p>
          {excelError && <div className="alert alert-error" role="alert">{excelError}</div>}
          <form className="form-stack" onSubmit={(event) => void importExcel(event)}>
            <label className="field"><span>Chọn file Excel *</span><input type="file" accept=".xlsx" required
              onChange={(event) => setExcelFile(event.target.files?.[0] ?? null)} /></label>
            <button type="submit" className="button button-primary" disabled={!excelFile || uploadingExcel}>
              {uploadingExcel ? "Đang nhập..." : "Tạo tài khoản từ file"}
            </button>
          </form>
        </section>
      </div>
    )}
    {accountOpen && (
      <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
        if (!saving && event.target === event.currentTarget) closeAccountForm();
      }}>
        <section className="details-modal" role="dialog" aria-modal="true" aria-labelledby="account-create-title">
          <div className="panel-heading">
            <h2 id="account-create-title">Tạo tài khoản</h2>
            <button type="button" className="text-button" onClick={closeAccountForm} disabled={saving}>Đóng</button>
          </div>
          {accountError && <div className="alert alert-error" role="alert">{accountError}</div>}
          <form className="form-stack" autoComplete="off" onSubmit={(event) => void createAccount(event)}>
            <fieldset className="account-create-role-field">
              <legend>Vai trò *</legend>
              <div className="account-create-role-options">
                {(["Nhân viên", "Quản lý"] as const).map((role) => <label key={role} className="account-create-role-option">
                  <input type="radio" name="account-role" required checked={newAccount.vaiTro === role}
                    onChange={() => setNewAccount((current) => ({ ...current, vaiTro: role }))} />
                  <span>{role}</span>
                </label>)}
              </div>
            </fieldset>
            <label className="field">
              <span>Họ tên *</span>
              <input required maxLength={50} value={newAccount.hoTen}
                onChange={(event) => setNewAccount((current) => ({ ...current, hoTen: event.target.value }))} />
            </label>
            <label className="field">
              <span>Tên đăng nhập *</span>
              <input required maxLength={50} autoComplete="off" value={newAccount.tenDangNhap}
                onChange={(event) => setNewAccount((current) => ({ ...current, tenDangNhap: event.target.value }))} />
            </label>
            <label className="field">
              <span>Email *</span>
              <input type="email" required maxLength={100} value={newAccount.email}
                onChange={(event) => setNewAccount((current) => ({ ...current, email: event.target.value }))} />
            </label>
            <label className="field">
              <span>Số điện thoại *</span>
              <input type="tel" required maxLength={20} value={newAccount.soDienThoai}
                onChange={(event) => setNewAccount((current) => ({ ...current, soDienThoai: event.target.value }))} />
            </label>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? "Đang tạo..." : "Tạo tài khoản"}
            </button>
          </form>
        </section>
      </div>
    )}
  </section>;
}

const EXPIRY_WARNING_DAYS = 7;

function vietnamToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function expiryWarningLimit(today: string) {
  const deadline = new Date(`${today}T00:00:00Z`);
  deadline.setUTCDate(deadline.getUTCDate() + EXPIRY_WARNING_DAYS);
  return deadline.toISOString().slice(0, 10);
}

function countInventoryWarnings(products: Product[], lots: StockLot[], today: string) {
  const expiryLimit = expiryWarningLimit(today);
  const expiringProducts = new Set(lots
    .filter((lot) => lot.conLai > 0 && lot.hanSuDung !== null && lot.hanSuDung <= expiryLimit)
    .map((lot) => lot.maHH));
  return products.filter((product) => product.soLuongTon <= 5 ||
    (product.maHH !== undefined && expiringProducts.has(product.maHH))).length;
}

type InventoryFilter = "all" | "low" | "expiry" | "over" | "out";

function inventoryAlertSets(products: Product[], lots: StockLot[], locations: StorageSlot[]) {
  const expiryLimit = expiryWarningLimit(vietnamToday());
  const expiring = new Set(lots.filter((lot) => lot.conLai > 0 && lot.hanSuDung !== null
    && lot.hanSuDung <= expiryLimit).map((lot) => lot.maHH));
  const slotQuantity = new Map<string, number>();
  const slotProducts = new Map<string, Set<string>>();
  const trackedQuantity = new Map<string, number>();
  const addToSlot = (code: string, productId: string, quantity: number) => {
    const slot = code.toLocaleUpperCase("vi");
    slotQuantity.set(slot, (slotQuantity.get(slot) ?? 0) + quantity);
    if (!slotProducts.has(slot)) slotProducts.set(slot, new Set());
    slotProducts.get(slot)!.add(productId);
  };
  for (const lot of lots) {
    if (lot.conLai <= 0) continue;
    trackedQuantity.set(lot.maHH, (trackedQuantity.get(lot.maHH) ?? 0) + lot.conLai);
    if (lot.viTri) addToSlot(lot.viTri, lot.maHH, lot.conLai);
  }
  for (const product of products) {
    if (!product.maHH || !product.viTriKe) continue;
    const untracked = Math.max(0, product.soLuongTon - (trackedQuantity.get(product.maHH) ?? 0));
    if (untracked > 0) addToSlot(product.viTriKe, product.maHH, untracked);
  }
  const overCapacity = new Set<string>();
  for (const location of locations) {
    const code = location.maViTriCode.toLocaleUpperCase("vi");
    if ((slotQuantity.get(code) ?? 0) > location.sucChua) {
      slotProducts.get(code)?.forEach((productId) => overCapacity.add(productId));
    }
  }
  return { expiring, overCapacity };
}

function Dashboard({ role, onNavigate }: { role: Role; onNavigate: (page: PageId) => void }) {
  const [dailySummary, setDailySummary] = useState({ inbound: "—", outbound: "—", pending: "—", lowStock: "—" });
  const [summaryReady, setSummaryReady] = useState(false);
  useEffect(() => {
    if (role !== "admin" && role !== "manager") return;
    let active = true;
    const loadDailySummary = async () => {
      const [reportResult, productsResult, lotsResult] = await Promise.allSettled([
        apiRequest<WarehouseReport>("/api/thong-ke"),
        apiRequest<Product[]>("/api/hang-hoa"),
        apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo"),
      ]);
      if (!active) return;
      const report = reportResult.status === "fulfilled" ? reportResult.value : null;
      const lowStock = productsResult.status === "fulfilled" && lotsResult.status === "fulfilled"
        ? countInventoryWarnings(productsResult.value, lotsResult.value, report?.ngay ?? vietnamToday()) : null;
      const format = new Intl.NumberFormat("vi-VN").format;
      setDailySummary({
        inbound: report ? format(report.soLuongNhapTrongNgay) : "—",
        outbound: report ? format(report.soLuongXuatTrongNgay) : "—",
        pending: typeof report?.soPhieuChoDuyet === "number" ? format(report.soPhieuChoDuyet) : "—",
        lowStock: lowStock === null ? "—" : String(lowStock),
      });
      setSummaryReady(true);
    };
    void loadDailySummary();
    return () => { active = false; };
  }, [role]);
  const cards: Record<Role, { page: PageId; icon: string; title: string; description: string }[]> = {
    admin: [
      { page: "accounts", icon: "♙", title: "Quản lý tài khoản", description: "Danh sách, phân quyền và tạo tài khoản quản lý." },
      { page: "reports", icon: "▤", title: "Thống kê & báo cáo", description: "Theo dõi lượng hàng nhập, xuất theo ngày và tháng." },
      { page: "audit-logs", icon: "◷", title: "Nhật ký thao tác", description: "Theo dõi thay đổi dữ liệu và tài khoản thực hiện." },
    ],
    manager: [
      { page: "reports", icon: "▤", title: "Thống kê & báo cáo", description: "Theo dõi lượng hàng nhập, xuất theo ngày và tháng." },
      { page: "partners", icon: "♧", title: "NCC / Khách hàng", description: "Danh sách và thông tin đối tác." },
      { page: "manage-inout", icon: "⇅", title: "Quản lý nhập xuất", description: "Xem và duyệt phiếu nhập hoặc phiếu xuất." },
      { page: "inventory", icon: "▣", title: "Quản lý hàng hóa", description: "Danh sách, thêm, sửa và xóa hàng hóa." },
      { page: "storage", icon: "▤", title: "Vị trí lưu trữ", description: "Sơ đồ kệ kho và chuyển vị trí hàng hóa." },
      { page: "categories", icon: "▤", title: "Quản lý danh mục", description: "Thêm và tra cứu danh mục hàng hóa." },
    ],
    employee: [
      { page: "outbound", icon: "↑", title: "Lập phiếu xuất kho", description: "Tạo phiếu xuất với các dòng hàng." },
      { page: "inbound", icon: "↓", title: "Lập phiếu nhập kho", description: "Tạo phiếu nhập với các dòng hàng." },
      { page: "inventory", icon: "▣", title: "Quản lý hàng hóa", description: "Xem danh sách và cập nhật hàng hóa." },
      { page: "storage", icon: "▤", title: "Vị trí lưu trữ", description: "Tra cứu sơ đồ kệ và hàng hóa tại từng ô." },
    ],
  };
  const roleName = role === "admin" ? "Quản trị viên" : role === "manager" ? "Quản lý" : "Nhân viên";

  return <section className="workspace-page">
    {(role === "admin" || role === "manager") && <section className="daily-overview"><div className="section-title"><h2>Tổng quan theo ngày</h2></div><div className="daily-summary-grid">{[
      { label: "Nhập kho hôm nay", value: dailySummary.inbound, unit: "sản phẩm", tone: "blue", icon: "↓" },
      { label: "Xuất kho hôm nay", value: dailySummary.outbound, unit: "sản phẩm", tone: "teal", icon: "↑" },
      { label: "Phiếu chờ duyệt", value: dailySummary.pending, unit: "phiếu", tone: "violet", icon: "◷" },
      { label: "Cảnh báo tồn kho", value: dailySummary.lowStock, unit: "sản phẩm", tone: "amber", icon: "!" },
    ].map(item => <article className="daily-summary-card" key={item.label}><span className={`daily-summary-icon ${item.tone}`}>{item.icon}</span><span className="daily-summary-label">{item.label}</span><strong>{summaryReady ? item.value : "…"}</strong><small>{item.value !== "—" ? item.unit : ""}</small></article>)}</div><p className="daily-summary-note">Cảnh báo tồn kho: mặt hàng còn tối đa 5 sản phẩm hoặc có lô còn hàng hết hạn trong {EXPIRY_WARNING_DAYS} ngày tới, bao gồm lô đã hết hạn.</p></section>}
    <section className="feature-section">
      <div className="section-title"><div><h2>Chức năng</h2></div><span className="role-pill">{roleName}</span></div>
      <div className="feature-grid">{cards[role].map((card,index)=><button className="feature-card" key={card.page} onClick={()=>onNavigate(card.page)}><span className={`feature-icon feature-icon-${index%4}`}>{card.icon}</span><strong>{card.title}</strong><span>{card.description}</span></button>)}</div>
    </section>
  </section>;
}

function ReportsPage() {
  const [report, setReport] = useState<WarehouseReport | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState({ tuNgay: "", denNgay: "", thang: "", maDM: "" });
  const [applied, setApplied] = useState<ReportFilterResult | null>(null);
  const [chartMode, setChartMode] = useState("7-ngay");
  const [chartDate, setChartDate] = useState(() => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); });
  const [chart, setChart] = useState<ReportChart | null>(null);
  const [topOutbound, setTopOutbound] = useState<TopOutboundReport | null>(null);
  const [inventoryValue, setInventoryValue] = useState<InventoryValueReport | null>(null);
  const [extraError, setExtraError] = useState("");
  const [extraLoaded, setExtraLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setReport(await apiRequest<WarehouseReport>("/api/thong-ke"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải thống kê.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => { void apiRequest<Category[]>("/api/danh-muc").then(setCategories).catch(() => setCategories([])); }, []);

  useEffect(() => {
    void Promise.allSettled([
      apiRequest<TopOutboundReport>("/api/thong-ke/top-san-pham-xuat").then(setTopOutbound),
      apiRequest<InventoryValueReport>("/api/thong-ke/gia-tri-ton-kho").then(setInventoryValue),
    ]).then(results => {
      if (results.some(result => result.status === "rejected")) setExtraError("Không thể tải một số biểu đồ báo cáo.");
      setExtraLoaded(true);
    });
  }, []);

  const searchReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearching(true);
    setError("");
    const params = new URLSearchParams();
    if (filter.tuNgay) params.set("tuNgay", filter.tuNgay);
    if (filter.denNgay) params.set("denNgay", filter.denNgay);
    if (filter.thang) {
      const [year, month] = filter.thang.split("-").map(Number);
      params.set("tuNgay", `${filter.thang}-01`);
      params.set("denNgay", `${filter.thang}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`);
    }
    if (filter.maDM) params.set("maDM", filter.maDM);
    try {
      setApplied(await apiRequest<ReportFilterResult>(`/api/thong-ke/bao-cao?${params.toString()}`));
      try {
        setTopOutbound(await apiRequest<TopOutboundReport>(`/api/thong-ke/top-san-pham-xuat?${params.toString()}`));
        setExtraError("");
      } catch {
        setTopOutbound(null);
        setExtraError("Không thể tải Top sản phẩm xuất kho.");
      }
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể lọc báo cáo."); }
    finally { setSearching(false); }
  };

  const loadChart = useCallback(async () => {
    const params = new URLSearchParams({ cheDo: chartMode });
    if (chartMode === "ngay") params.set("ngay", chartDate);
    try { setChart(await apiRequest<ReportChart>(`/api/thong-ke/bieu-do?${params.toString()}`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải biểu đồ."); }
  }, [chartMode, chartDate]);
  useEffect(() => { void loadChart(); }, [loadChart]);

  const formatQuantity = (quantity: number) => new Intl.NumberFormat("vi-VN").format(quantity);
  const monthLabel = report
    ? new Date(`${report.thang}-01T00:00:00`).toLocaleDateString("vi-VN", { month: "long", year: "numeric" })
    : "";

  const dailyInbound = applied ? (applied.tuNgay === applied.denNgay ? applied.soLuongNhap : 0) : report?.soLuongNhapTrongNgay ?? 0;
  const dailyOutbound = applied ? (applied.tuNgay === applied.denNgay ? applied.soLuongXuat : 0) : report?.soLuongXuatTrongNgay ?? 0;
  const monthlyInbound = applied ? applied.soLuongNhap : report?.soLuongNhapTrongThang ?? 0;
  const monthlyOutbound = applied ? applied.soLuongXuat : report?.soLuongXuatTrongThang ?? 0;

  return <section className="workspace-page">
    <section className="panel data-panel report-summary-panel">
      <div className="panel-heading">
        <div><h2>Báo cáo nhập / xuất</h2><p>Lọc số liệu theo ngày, tháng và danh mục.</p></div>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form className="report-filter-form" onSubmit={event => void searchReport(event)}>
        <label className="field"><span>Từ ngày</span><input type="date" value={filter.tuNgay} disabled={Boolean(filter.thang)} onChange={event => setFilter(current => ({ ...current, tuNgay: event.target.value, thang: "" }))} /></label>
        <label className="field"><span>Đến ngày</span><input type="date" value={filter.denNgay} disabled={Boolean(filter.thang)} onChange={event => setFilter(current => ({ ...current, denNgay: event.target.value, thang: "" }))} /></label>
        <label className="field"><span>Tên danh mục</span><select value={filter.maDM} onChange={event => setFilter(current => ({ ...current, maDM: event.target.value }))}><option value="">Tất cả danh mục</option>{categories.map(category => <option key={category.maDM} value={category.maDM}>{category.tenDM}</option>)}</select></label>
        <div className="report-filter-actions"><button className="button button-primary" type="submit" disabled={searching}>{searching ? "Đang tìm..." : "Tìm kiếm"}</button><button className="button button-secondary" type="button" onClick={() => { setFilter({ tuNgay: "", denNgay: "", thang: "", maDM: "" }); setApplied(null); void apiRequest<TopOutboundReport>("/api/thong-ke/top-san-pham-xuat").then(setTopOutbound).catch(() => setExtraError("Không thể tải Top sản phẩm xuất.")); }}>Xóa bộ lọc</button></div>
      </form>
      {loading ? <div className="loading-state">Đang tải thống kê...</div> : <>
        <div className="report-grid report-grid-two-rows">
          <article className="report-card"><span>Nhập trong ngày · {report?.ngay}</span><strong>{formatQuantity(dailyInbound)}</strong><small>sản phẩm</small></article>
          <article className="report-card"><span>Xuất trong ngày · {report?.ngay}</span><strong>{formatQuantity(dailyOutbound)}</strong><small>sản phẩm</small></article>
          <article className="report-card"><span>Nhập trong tháng · {filter.thang || monthLabel}</span><strong>{formatQuantity(monthlyInbound)}</strong><small>sản phẩm</small></article>
          <article className="report-card"><span>Xuất trong tháng · {filter.thang || monthLabel}</span><strong>{formatQuantity(monthlyOutbound)}</strong><small>sản phẩm</small></article>
        </div>
        <div className="table-wrap report-category-table-wrap"><table><thead><tr><th>Danh mục</th><th>Nhập</th><th>Xuất</th></tr></thead><tbody>{applied?.theoDanhMuc.map(row => <tr key={row.maDM}><th scope="row">{row.tenDM}</th><td>{formatQuantity(row.soLuongNhap)}</td><td>{formatQuantity(row.soLuongXuat)}</td></tr>)}{(!applied || applied.theoDanhMuc.length === 0) && <tr><td colSpan={3} className="report-empty-row">{applied ? "Không có dữ liệu cho bộ lọc này." : "Chọn bộ lọc và nhấn Tìm kiếm để xem thông tin nhập xuất."}</td></tr>}</tbody></table></div>
      </>}
    </section>
    <section className="panel data-panel report-chart-panel">
      <div className="panel-heading"><div><h2>Biểu đồ thống kê nhập xuất kho</h2><p>So sánh lượng nhập, xuất và tồn kho lũy kế.</p></div></div>
      <div className="report-chart-toolbar"><div className="report-period-buttons">{[["ngay", "Ngày"], ["7-ngay", "7 ngày gần nhất"], ["30-ngay", "30 ngày gần nhất"], ["12-thang", "12 tháng từ hiện tại"]].map(([mode, label]) => <button type="button" key={mode} className={`button ${chartMode === mode ? "button-primary" : "button-secondary"}`} onClick={() => setChartMode(mode)}>{label}</button>)}</div>{chartMode === "ngay" && <label className="field"><span>Chọn ngày</span><input type="date" value={chartDate} onChange={event => setChartDate(event.target.value)} /></label>}</div>
      {chart?.moc.length ? <ReportChartView chart={chart} /> : <div className="loading-state">Đang tải biểu đồ...</div>}
      <div className="report-chart-legend"><span><i className="legend-in"/>Nhập kho</span><span><i className="legend-out"/>Xuất kho</span><span><i className="legend-stock"/>Tồn kho lũy kế</span></div>
    </section>
    {extraError && <div className="alert alert-error" role="alert">{extraError}</div>}
    <div className="report-insight-grid">
      <section className="panel data-panel report-insight-panel">
        <div className="panel-heading"><div><h2>Top sản phẩm xuất kho nhiều nhất</h2><p>{topOutbound ? `${topOutbound.tuNgay} – ${topOutbound.denNgay} · Top 5 theo số lượng xuất` : "30 ngày gần nhất · Top 5 theo số lượng xuất"}</p></div></div>
        {topOutbound === null ? <div className="report-insight-empty">{extraLoaded ? "Không thể tải dữ liệu sản phẩm xuất kho." : "Đang tải biểu đồ..."}</div> : topOutbound.sanPham.length === 0 ? <div className="report-insight-empty">Không có sản phẩm xuất kho trong khoảng thời gian này.</div> : <TopOutboundChart report={topOutbound} />}
      </section>
      <section className="panel data-panel report-insight-panel">
        <div className="panel-heading"><div><h2>Giá trị hàng tồn kho</h2><p>Theo danh mục · Tồn kho hiện tại</p></div></div>
        {inventoryValue === null ? <div className="report-insight-empty">{extraLoaded ? "Không thể tải giá trị hàng tồn kho." : "Đang tải biểu đồ..."}</div> : inventoryValue.theoDanhMuc.length === 0 ? <div className="report-insight-empty">Chưa có hàng tồn kho được định giá.</div> : <InventoryValueChart report={inventoryValue} />}
        {inventoryValue && inventoryValue.soLuongChuaCoGiaVon > 0 && <p className="report-cost-note">{formatQuantity(inventoryValue.soLuongChuaCoGiaVon)} đơn vị tồn chưa có giá vốn, chưa tính vào tổng giá trị.</p>}
      </section>
    </div>
  </section>;
}

function TopOutboundChart({ report }: { report: TopOutboundReport }) {
  const max = Math.max(...report.sanPham.map(item => item.soLuongXuat));
  return <div className="report-top-bars" role="img" aria-label="Top 5 sản phẩm xuất kho theo số lượng">
    {report.sanPham.map(item => <div className="report-top-row" key={item.maHH} title={`${item.maHH} · ${item.tenHH}: ${new Intl.NumberFormat("vi-VN").format(item.soLuongXuat)} sản phẩm`}>
      <div className="report-top-label"><strong>{item.tenHH}</strong><span>{item.maHH}</span></div>
      <div className="report-top-track"><div className="report-top-bar" style={{ width: `${Math.max(3, item.soLuongXuat / max * 100)}%` }} /></div>
      <strong className="report-top-value">{new Intl.NumberFormat("vi-VN").format(item.soLuongXuat)}</strong>
    </div>)}
  </div>;
}

function InventoryValueChart({ report }: { report: InventoryValueReport }) {
  const colors = ["#1768c4", "#0d9488", "#f59e0b", "#6366f1", "#ec4899", "#64748b"];
  const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);
  let progress = 0;
  const stops = report.theoDanhMuc.map((item, index) => {
    const start = progress;
    progress += item.giaTri / report.tongGiaTri * 100;
    return `${colors[index % colors.length]} ${start}% ${progress}%`;
  });
  return <div className="report-value-layout">
    <div className="report-doughnut" role="img" aria-label={`Tổng giá trị hàng tồn kho ${money(report.tongGiaTri)}`} style={{ background: `conic-gradient(${stops.join(", ")})` }}>
      <div className="report-doughnut-center"><span>Tổng giá trị</span><strong>{money(report.tongGiaTri)}</strong></div>
    </div>
    <ul className="report-value-legend">{report.theoDanhMuc.map((item, index) => <li key={item.maDM} title={`${item.tenDM}: ${money(item.giaTri)}`}><i style={{ background: colors[index % colors.length] }} /><span>{item.tenDM}</span><strong>{money(item.giaTri)}</strong><small>{new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(item.giaTri / report.tongGiaTri * 100)}%</small></li>)}</ul>
  </div>;
}

function ManageInboundOutboundPage() {
  const [activeTab, setActiveTab] = useState<"inbound" | "outbound">("inbound");
  return <section className="workspace-page">
    <div className="tabs inventory-tabs" role="tablist" aria-label="Loại phiếu cần duyệt">
      <button type="button" role="tab" aria-selected={activeTab === "inbound"} className={activeTab === "inbound" ? "tab-active" : ""} onClick={() => setActiveTab("inbound")}>Duyệt nhập</button>
      <button type="button" role="tab" aria-selected={activeTab === "outbound"} className={activeTab === "outbound" ? "tab-active" : ""} onClick={() => setActiveTab("outbound")}>Duyệt xuất</button>
    </div>
    {activeTab === "inbound"
      ? <DocumentPage key="approve-inbound" kind="inbound" approval />
      : <DocumentPage key="approve-outbound" kind="outbound" approval />}
  </section>;
}

function StoragePage({ canManage }: { canManage: boolean }) {
  const [slots, setSlots] = useState<StorageSlot[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [rackConfigs, setRackConfigs] = useState<StorageRack[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedRack, setSelectedRack] = useState("");
  const [selectedSlotCode, setSelectedSlotCode] = useState<string | null>(null);
  const [destination, setDestination] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [occupancyFilter, setOccupancyFilter] = useState<"all" | "empty" | "normal" | "near" | "full">("all");
  const [rackFormOpen, setRackFormOpen] = useState(false);
  const [newRack, setNewRack] = useState({ maKe: "", soTang: "4", soOViTang: "5", sucChuaMoiO: "50", danhMucChoPhep: [] as number[] });
  const [rackPage, setRackPage] = useState(1);
  const [editingRack, setEditingRack] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [slotData, productData, lots, rackData, categoryData] = await Promise.all([
        apiRequest<StorageSlot[]>("/api/vi-tri-kho"),
        apiRequest<Product[]>("/api/hang-hoa"),
        apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo"),
        apiRequest<StorageRack[]>("/api/vi-tri-kho/day-ke"),
        apiRequest<CategoryOption[]>("/api/danh-muc/lua-chon"),
      ]);
      setSlots(slotData);
      setRackConfigs(rackData);
      setCategories(categoryData);
      const placed = productData.flatMap(product => {
        const balances = new Map<string, number>();
        const productLots = lots.filter(lot => lot.maHH === product.maHH && lot.viTri && lot.conLai > 0);
        for (const lot of productLots) {
          const location = slotData.find(slot => slot.maViTriCode.toLocaleUpperCase("vi") === lot.viTri.toLocaleUpperCase("vi"))?.maViTriCode ?? lot.viTri;
          balances.set(location, (balances.get(location) ?? 0) + lot.conLai);
        }
        const trackedQuantity = productLots.reduce((total, lot) => total + lot.conLai, 0);
        if (product.viTriKe && product.soLuongTon > trackedQuantity) {
          const location = slotData.find(slot => slot.maViTriCode.toLocaleUpperCase("vi") === product.viTriKe?.toLocaleUpperCase("vi"))?.maViTriCode ?? product.viTriKe;
          balances.set(location, (balances.get(location) ?? 0) + product.soLuongTon - trackedQuantity);
        }
        return Array.from(balances, ([viTriKe, soLuongTon]) => ({ ...product, viTriKe, soLuongTon }));
      });
      setProducts(placed);
      if (!rackData.some(rack => rack.maKe === selectedRack)) setSelectedRack(rackData[0]?.maKe ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải sơ đồ kho.");
    } finally {
      setLoading(false);
    }
  }, [selectedRack]);
  useEffect(() => { void load(); }, [load]);

  const racks = rackConfigs.map(rack => rack.maKe).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const rackSlots = slots.filter(slot => slot.maKe === selectedRack);
  const selectedRackInfo = rackConfigs.find(rack => rack.maKe === selectedRack);
  const selectedSlot = slots.find(slot => slot.maViTriCode === selectedSlotCode) ?? null;
  const slotProducts = selectedSlot ? products.filter(product => product.viTriKe?.toLocaleUpperCase("vi") === selectedSlot.maViTriCode.toLocaleUpperCase("vi")) : [];
  useEffect(() => {
    if (!selectedSlotCode) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedSlotCode(null);
        setDestination("");
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedSlotCode]);
  const moveProduct = async (product: Product) => {
    if (!product.maHH || !destination) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/vi-tri-kho/hang-hoa/${encodeURIComponent(product.maHH)}`, {
        method: "PATCH",
        body: JSON.stringify({ maViTriCode: destination, tuViTri: selectedSlotCode }),
      });
      setNotice(`Đã chuyển ${product.tenHH} đến ${destination}.`);
      setSelectedSlotCode(destination);
      setDestination("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể chuyển vị trí.");
    } finally {
      setSaving(false);
    }
  };

  const saveRack = async () => {
    const maKe = newRack.maKe.trim();
    if (!maKe) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const saved = await apiRequest<StorageSlot[]>(editingRack
        ? `/api/vi-tri-kho/day-ke/${encodeURIComponent(editingRack)}`
        : "/api/vi-tri-kho/day-ke", {
        method: editingRack ? "PUT" : "POST",
        body: JSON.stringify({
          maKe,
          soTang: Number(newRack.soTang),
          soOViTang: Number(newRack.soOViTang),
          sucChuaMoiO: Number(newRack.sucChuaMoiO),
          danhMucChoPhep: newRack.danhMucChoPhep,
        }),
      });
      setNewRack({ maKe: "", soTang: "4", soOViTang: "5", sucChuaMoiO: "50", danhMucChoPhep: [] });
      setRackFormOpen(false);
      setEditingRack(null);
      await load();
      setSelectedRack(saved[0]?.maKe ?? maKe.toUpperCase());
      setSelectedSlotCode(null);
      setRackPage(1);
      setNotice(editingRack
        ? `Đã cập nhật kệ ${maKe.toUpperCase()}.`
        : `Đã tạo kệ ${maKe.toUpperCase()} với ${newRack.soTang} tầng, mỗi tầng ${newRack.soOViTang} ô.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu thông tin kệ.");
    } finally { setSaving(false); }
  };

  const editRack = (rack: StorageRack) => {
    setEditingRack(rack.maKe);
    setNewRack({
      maKe: rack.maKe,
      soTang: String(rack.soTang),
      soOViTang: String(rack.soOViTang),
      sucChuaMoiO: String(rack.sucChuaMoiO),
      danhMucChoPhep: [...rack.danhMucChoPhep],
    });
    setRackFormOpen(true);
  };

  const startCreateRack = () => {
    setEditingRack(null);
    setNewRack({ maKe: "", soTang: "4", soOViTang: "5", sucChuaMoiO: "50", danhMucChoPhep: [] });
    setRackFormOpen(true);
  };

  const deleteRack = async (rack: string) => {
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest<void>(`/api/vi-tri-kho/day-ke/${encodeURIComponent(rack)}`, { method: "DELETE" });
      if (selectedRack === rack) { setSelectedSlotCode(null); setSelectedRack(""); }
      setNotice(`Đã xóa dãy kệ ${rack}.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa dãy kệ.");
    } finally { setSaving(false); }
  };

  const occupancy = (slot: StorageSlot) => products
    .filter(product => product.viTriKe?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi"))
    .reduce((sum, product) => sum + (product.soLuongTon ?? 0), 0);
  const rackStats = (rack: string) => {
    const rackRows = slots.filter(slot => slot.maKe === rack);
    const capacity = rackRows.reduce((sum, slot) => sum + slot.sucChua, 0);
    const quantity = rackRows.reduce((sum, slot) => sum + occupancy(slot), 0);
    const ratio = capacity ? quantity / capacity * 100 : 0;
    const percent = Math.min(100, Math.round(ratio));
    const config = rackConfigs.find(item => item.maKe === rack);
    const status = ratio === 0 ? "empty" : ratio >= 100 ? "full" : ratio > 80 ? "near" : "normal";
    return { rackRows, capacity, quantity, percent, config, status };
  };
  const visibleRacks = racks.filter(rack => {
    const stats = rackStats(rack);
    const categoryMatches = !categoryFilter || !stats.config?.danhMucChoPhep.length
      || stats.config.danhMucChoPhep.includes(Number(categoryFilter));
    return categoryMatches && (occupancyFilter === "all" || stats.status === occupancyFilter);
  });
  const rackPageCount = Math.max(1, Math.ceil(visibleRacks.length / 4));
  const safeRackPage = Math.min(rackPage, rackPageCount);
  const pagedRacks = visibleRacks.slice((safeRackPage - 1) * 4, safeRackPage * 4);

  return <section className="workspace-page">
    {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`} role={error ? "alert" : "status"}>{error || notice}</div>}
    <section className="storage-layout">
      <aside className="panel storage-filters">
        <div className="storage-sidebar-heading">
          <div className="panel-heading"><div><h2>Bộ lọc</h2><p>{visibleRacks.length}/{racks.length} kệ phù hợp</p></div></div>
          {canManage && <button type="button" className="button button-primary" onClick={startCreateRack} disabled={saving}>+ Thêm kệ</button>}
        </div>
        <label className="field">
          <span>Danh mục được phép</span>
          <select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); setRackPage(1); }}>
            <option value="">Tất cả danh mục</option>
            {categories.map(category => <option key={category.maDM} value={category.maDM}>{category.tenDM}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Tình trạng sức chứa</span>
          <select value={occupancyFilter} onChange={event => { setOccupancyFilter(event.target.value as typeof occupancyFilter); setRackPage(1); }}>
            <option value="all">Tất cả tình trạng</option>
            <option value="near">Sắp đầy (&gt;80%)</option>
            <option value="empty">Trống (0%)</option>
            <option value="normal">Bình thường (1–80%)</option>
            <option value="full">Đầy (100%)</option>
          </select>
        </label>
        <div className="storage-sidebar-list-heading">
          <div><h2>Danh sách kệ</h2><p>{loading ? "Đang tải..." : `${visibleRacks.length} kệ phù hợp`}</p></div>
        </div>
        {loading ? <div className="loading-state">Đang tải danh sách kệ...</div> : pagedRacks.length === 0
          ? <EmptyState message="Không có kệ phù hợp với bộ lọc đã chọn." />
          : <div className="storage-rack-grid">{pagedRacks.map(rack => {
            const stats = rackStats(rack);
            const categoryNames = stats.config?.danhMucChoPhep.length
              ? stats.config.danhMucChoPhep.map(id => categories.find(category => category.maDM === id)?.tenDM ?? `Danh mục #${id}`)
              : ["Tất cả danh mục"];
            const statusLabel = stats.status === "empty" ? "Trống"
              : stats.status === "full" ? "Đầy"
                : stats.status === "near" ? "Sắp đầy" : "Đang sử dụng";
            return <article key={rack} className={`storage-rack-card ${selectedRack === rack ? "storage-rack-card-active" : ""}`}>
              <button type="button" className="storage-rack-card-select" aria-pressed={selectedRack === rack}
                onClick={() => { setSelectedRack(rack); setSelectedSlotCode(null); }}>
                <span className="storage-rack-card-title"><strong>Kệ {rack}</strong><small className={`storage-rack-status storage-rack-status-${stats.status}`}>{statusLabel}</small></span>
                <span className="storage-rack-categories"><strong>Danh mục:</strong> {categoryNames.join(", ")}</span>
                <span className="storage-rack-meta">Sức chứa {stats.config?.sucChuaMoiO ?? stats.rackRows[0]?.sucChua ?? 0} sản phẩm/ô</span>
                <span className="storage-rack-progress"><i><b className={`storage-rack-progress-${stats.status}`} style={{ width: `${stats.percent}%` }} /></i><small>{stats.percent}% ({stats.quantity.toLocaleString("vi-VN")} / {stats.capacity.toLocaleString("vi-VN")})</small></span>
              </button>
              {canManage && <div className="storage-rack-card-actions">
                <button type="button" className="storage-rack-icon-button storage-rack-edit" disabled={saving}
                  aria-label={`Sửa kệ ${rack}`} title={`Sửa kệ ${rack}`} onClick={() => stats.config && editRack(stats.config)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.3-.9L19 8.4a2.1 2.1 0 0 0-3-3L5.3 16.1 4 20Z" /></svg>
                </button>
                <button type="button" className="storage-rack-icon-button storage-rack-delete" disabled={saving}
                  aria-label={`Xóa kệ ${rack}`} title={`Xóa kệ ${rack}`} onClick={() => void deleteRack(rack)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" /></svg>
                </button>
              </div>}
            </article>;
          })}</div>}
        {visibleRacks.length > 0 && <div className="storage-pagination">
          <button type="button" className="button button-secondary" disabled={safeRackPage <= 1}
            onClick={() => setRackPage(page => Math.max(1, page - 1))}>Trước</button>
          <span>Trang {safeRackPage}/{rackPageCount}</span>
          <button type="button" className="button button-secondary" disabled={safeRackPage >= rackPageCount}
            onClick={() => setRackPage(page => Math.min(rackPageCount, page + 1))}>Sau</button>
        </div>}
      </aside>

      <div className="storage-main">
        <section className="panel data-panel storage-map-panel">
          <div className="panel-heading"><div><h2>{selectedRack ? `Sơ đồ kệ ${selectedRack}` : "Sơ đồ kệ"}{rackSlots[0] ? ` (${rackSlots[0].khuVuc})` : ""}</h2><p>{selectedRackInfo?.danhMucChoPhep.length ? `Danh mục: ${selectedRackInfo.danhMucChoPhep.map(id => categories.find(category => category.maDM === id)?.tenDM ?? `#${id}`).join(", ")}` : selectedRack ? "Kệ cho phép lưu mọi danh mục." : "Chọn một kệ để xem sơ đồ tầng và tình trạng sức chứa."}</p></div><button type="button" className="button button-secondary" onClick={() => void load()} disabled={loading}>Làm mới</button></div>
          {selectedRack && selectedRackInfo && <div className="storage-rack-overview">
            <div className="storage-rack-overview-categories">
              <strong>Danh mục lưu trữ</strong>
              {(selectedRackInfo.danhMucChoPhep.length
                ? selectedRackInfo.danhMucChoPhep.map(id => categories.find(category => category.maDM === id)?.tenDM ?? `#${id}`)
                : ["Tất cả danh mục"]).map(name => <span key={name}>{name}</span>)}
            </div>
            <div className="storage-rack-overview-stat"><strong>{(selectedRackInfo.soTang * selectedRackInfo.soOViTang * selectedRackInfo.sucChuaMoiO).toLocaleString("vi-VN")}</strong><span>Sức chứa tối đa</span></div>
          </div>}
          {!selectedRack ? <EmptyState message="Chọn một kệ trong danh sách để xem các tầng và ô lưu trữ." />
          : loading ? <div className="loading-state">Đang tải sơ đồ...</div>
          : <>{Array.from({ length: selectedRackInfo?.soTang ?? 0 }, (_, index) => (selectedRackInfo?.soTang ?? 0) - index).map(level => {
            const levelSlots = rackSlots.filter(slot => slot.tang === level).sort((a, b) => a.viTriO - b.viTriO);
            return <div className="storage-level-row" key={level}><strong className="storage-level-label">Tầng {level}</strong><div className="storage-bin-grid" style={{ gridTemplateColumns: `repeat(${Math.min(selectedRackInfo?.soOViTang ?? 1, 8)}, minmax(82px, 1fr))` }}>{Array.from({ length: selectedRackInfo?.soOViTang ?? 0 }, (_, index) => levelSlots.find(slot => slot.viTriO === index + 1)).map((slot, index) => {
              if (!slot) return <div className="storage-bin storage-bin-missing" key={`${selectedRack}-${level}-${index + 1}`}><strong>{selectedRack}-T{level}-{String(index + 1).padStart(2, "0")}</strong><span>0/{selectedRackInfo?.sucChuaMoiO ?? 0}</span><small>Ô chưa khởi tạo</small></div>;
              const quantity = occupancy(slot);
              const ratio = slot.sucChua ? quantity / slot.sucChua * 100 : 0;
              const percent = Math.min(100, Math.round(ratio));
              const status = ratio === 0 ? "empty" : ratio >= 100 ? "full" : ratio > 80 ? "near" : "normal";
              return <button type="button" key={slot.maViTri} className={`storage-bin storage-bin-${status} ${selectedSlotCode === slot.maViTriCode ? "storage-bin-selected" : ""}`} onClick={() => { setSelectedSlotCode(slot.maViTriCode); setDestination(""); }}>
                <strong>{slot.maViTriCode}</strong><span>{quantity}/{slot.sucChua} sản phẩm</span><small>{slotProductsCount(products, slot.maViTriCode)} mã hàng</small><i><b style={{ width: `${percent}%` }} /></i>
              </button>;
            })}</div></div>;
          })}
          <div className="storage-legend"><span><i className="legend-empty"/>Trống</span><span><i className="legend-normal"/>Bình thường</span><span><i className="legend-near"/>Sắp đầy</span><span><i className="legend-full"/>Đầy</span></div></>}
        </section>

        {selectedSlot && <div className="modal-backdrop storage-slot-modal-backdrop"
          onMouseDown={event => { if (event.target === event.currentTarget) { setSelectedSlotCode(null); setDestination(""); } }}>
          <section className="details-modal storage-details storage-slot-modal" role="dialog" aria-modal="true" aria-labelledby="storage-slot-title">
          <div className="panel-heading"><div><h2 id="storage-slot-title">Chi tiết ô vị trí: {selectedSlot.maViTriCode}</h2><p>Khu {selectedSlot.khuVuc} · tầng {selectedSlot.tang} · ô {selectedSlot.viTriO} · sức chứa {selectedSlot.sucChua}</p></div><button type="button" className="text-button" onClick={() => { setSelectedSlotCode(null); setDestination(""); }}>Đóng</button></div>
          {slotProducts.length ? <>
            <div className="table-wrap"><table><thead><tr><th>Mã hàng</th><th>Tên hàng hóa</th><th>Số lượng</th><th>Danh mục</th></tr></thead><tbody>{slotProducts.map(product => <tr key={product.maHH}><td>#{product.maHH}</td><td>{product.tenHH}</td><td>{product.soLuongTon} {product.donViTinh}</td><td>{product.tenDM}</td></tr>)}</tbody></table></div>
            {canManage && slotProducts.map(product => <div className="storage-move-row" key={`move-${product.maHH}`}><label className="field"><span>Chuyển sản phẩm sang vị trí</span><select value={destination} onChange={event => setDestination(event.target.value)}><option value="">Chọn vị trí còn trống</option>{slots.filter(slot => (!slot.danhMucChoPhep?.length || slot.danhMucChoPhep.includes(product.maDM ?? -1)) && !products.some(item => item.maHH !== product.maHH && item.viTriKe?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi")) && slot.maViTriCode !== product.viTriKe).map(slot => <option key={slot.maViTri} value={slot.maViTriCode}>{slot.maViTriCode} · sức chứa {slot.sucChua}</option>)}</select></label><button type="button" className="button button-primary" disabled={!destination || saving} onClick={() => void moveProduct(product)}>{saving ? "Đang chuyển..." : "Chuyển vị trí"}</button></div>)}
          </> : <EmptyState message="Ô kệ này hiện chưa có sản phẩm." />}
          </section>
        </div>}
      </div>
    </section>
    {rackFormOpen && <div className="modal-backdrop storage-rack-modal-backdrop"
      onMouseDown={event => { if (!saving && event.target === event.currentTarget) { setRackFormOpen(false); setEditingRack(null); } }}>
      <section className="details-modal storage-rack-modal" role="dialog" aria-modal="true" aria-labelledby="storage-rack-title">
        <div className="panel-heading">
          <div><h2 id="storage-rack-title">{editingRack ? `Sửa kệ ${editingRack}` : "Thêm kệ lưu trữ"}</h2></div>
          <button type="button" className="text-button" disabled={saving} onClick={() => { setRackFormOpen(false); setEditingRack(null); }}>Đóng</button>
        </div>
        <form className="storage-rack-form" onSubmit={event => { event.preventDefault(); void saveRack(); }}>
          <label className="field">
            <span>Mã kệ *</span>
            <input required maxLength={20} pattern="[A-Za-z0-9]+" placeholder="Ví dụ: A1" value={newRack.maKe} readOnly={!!editingRack}
              onChange={event => setNewRack(current => ({ ...current, maKe: event.target.value }))} />
          </label>
          <div className="storage-rack-form-grid">
            <label className="field">
              <span>Số tầng *</span>
              <input required type="number" min={1} max={50} step={1} value={newRack.soTang}
                onChange={event => setNewRack(current => ({ ...current, soTang: event.target.value }))} />
            </label>
            <label className="field">
              <span>Số ô mỗi tầng *</span>
              <input required type="number" min={1} max={50} step={1} value={newRack.soOViTang}
                onChange={event => setNewRack(current => ({ ...current, soOViTang: event.target.value }))} />
            </label>
          </div>
          <label className="field">
            <span>Sức chứa tối đa mỗi ô *</span>
            <input required type="number" min={1} max={100000} step={1} value={newRack.sucChuaMoiO}
              onChange={event => setNewRack(current => ({ ...current, sucChuaMoiO: event.target.value }))} />
          </label>
          <fieldset className="storage-category-field">
            <legend>Danh mục hàng hóa được phép lưu trữ</legend>
            <div className="storage-category-options">
              {categories.map(category => <label key={category.maDM} className="storage-category-option">
                <input type="checkbox" checked={newRack.danhMucChoPhep.includes(category.maDM)}
                  onChange={event => setNewRack(current => ({
                    ...current,
                    danhMucChoPhep: event.target.checked
                      ? [...current.danhMucChoPhep, category.maDM]
                      : current.danhMucChoPhep.filter(id => id !== category.maDM),
                  }))} />
                <span>{category.tenDM}</span>
              </label>)}
              {!categories.length && <small>Chưa có danh mục hoạt động. Để trống đồng nghĩa kệ nhận mọi danh mục.</small>}
            </div>
            <small>Không chọn danh mục nào nghĩa là kệ nhận mọi danh mục.</small>
          </fieldset>
          {editingRack && <small className="storage-edit-note">Không thể giảm kích thước nếu các ô bị bỏ đang chứa hàng. Danh mục cũng không thể đổi theo cách làm sai điều kiện lưu trữ của hàng hiện có.</small>}
          <div className="storage-rack-summary">
            <strong>{(Number(newRack.soTang) || 0) * (Number(newRack.soOViTang) || 0)}</strong><span>ô</span>
            <strong>{(Number(newRack.soTang) || 0) * (Number(newRack.soOViTang) || 0) * (Number(newRack.sucChuaMoiO) || 0)}</strong><span>sản phẩm sức chứa</span>
          </div>
          <div className="wms-actions">
            <button type="button" className="button button-secondary" disabled={saving} onClick={() => { setRackFormOpen(false); setEditingRack(null); }}>Hủy</button>
            <button type="submit" className="button button-primary" disabled={saving || !newRack.maKe.trim()}>
              {saving ? "Đang lưu..." : editingRack ? "Lưu thay đổi" : "Tạo kệ"}
            </button>
          </div>
        </form>
      </section>
    </div>}
  </section>;
}

function slotProductsCount(products: Product[], code: string) {
  return products.filter(product => product.viTriKe?.toLocaleUpperCase("vi") === code.toLocaleUpperCase("vi")).length;
}

function ReportChartView({ chart }: { chart: ReportChart }) {
  const width = Math.max(900, chart.moc.length * 47), height = 300, left = 48, right = 20, top = 20, bottom = 44;
  const max = Math.max(1, ...chart.moc.flatMap(point => [point.soLuongNhap, point.soLuongXuat]));
  const cumulative = chart.moc.map(point => point.tonKhoLuyKe);
  const stockMax = Math.max(max, ...cumulative.map(value => Math.max(value ?? 0, 0)), 1);
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const slot = plotWidth / chart.moc.length, barWidth = Math.min(30, slot * .3);
  const y = (value: number, scale = max) => top + plotHeight - (Math.max(0, value) / scale) * plotHeight;
  const points = chart.moc.flatMap((_, index) => cumulative[index] === null ? [] : [`${left + slot * index + slot / 2},${y(cumulative[index]!, stockMax)}`]).join(" ");
  return <div className="report-chart-scroll"><svg className="report-chart" style={{ minWidth: width }} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Biểu đồ số lượng hàng nhập, xuất và tồn kho lũy kế">
    {[0, .25, .5, .75, 1].map(step => <g key={step}><line x1={left} x2={width - right} y1={top + plotHeight * step} y2={top + plotHeight * step} className="chart-grid-line"/><text x={left - 9} y={top + plotHeight * step + 4} textAnchor="end" className="chart-axis-label">{Math.round(max * (1 - step)).toLocaleString("vi-VN")}</text></g>)}
    {chart.moc.map((point, index) => { const center = left + slot * index + slot / 2; return <g key={point.ngay + index}><rect x={center - barWidth - 2} y={y(point.soLuongNhap)} width={barWidth} height={Math.max(0, top + plotHeight - y(point.soLuongNhap))} rx="4" className="chart-in-bar"><title>{point.nhan}: Nhập {point.soLuongNhap}</title></rect><rect x={center + 2} y={y(point.soLuongXuat)} width={barWidth} height={Math.max(0, top + plotHeight - y(point.soLuongXuat))} rx="4" className="chart-out-bar"><title>{point.nhan}: Xuất {point.soLuongXuat}</title></rect><text x={center} y={height - 15} textAnchor="middle" className="chart-axis-label">{point.nhan}</text></g>; })}
    <polyline points={points} fill="none" className="chart-stock-line"/>{chart.moc.map((_, index) => { const center = left + slot * index + slot / 2; const value = cumulative[index]; return value === null ? null : <circle key={`dot-${chart.moc[index].ngay}-${index}`} cx={center} cy={y(value, stockMax)} r="3" className="chart-stock-dot"><title>{chart.moc[index].nhan}: Tồn lũy kế {value}</title></circle>; })}
  </svg></div>;
}

export default function Workspace({ page, role, employeeId, onNavigate }: WorkspaceProps) {
  if (page === "dashboard") return <Dashboard role={role} onNavigate={onNavigate} />;
  if (page === "profile") return <ProfilePage />;
  if (page === "reports") return <ReportsPage />;
  if (page === "manage-inout") return <ManageInboundOutboundPage />;
  if (page === "storage") return <StoragePage canManage={role === "manager" || role === "admin"} />;
  if (page === "accounts") return <AccountsPage />;
  if (page === "audit-logs" && role === "admin") return <AuditLogsPage />;
  if (page === "categories" && role !== "employee") return <CategoryPage />;
  if (page === "inbound" || page === "outbound") return <DocumentPage key={page} kind={page} employeeId={employeeId} />;
  if (page === "approve-inbound") return <DocumentPage key={page} kind="inbound" approval />;
  if (page === "approve-outbound") return <DocumentPage key={page} kind="outbound" approval />;
  if (page === "partners") return <PartnersPage />;
  return <InventoryPage role={role} />;
}

function InventoryPage({ role }: { role: Role }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [locations, setLocations] = useState<StorageSlot[]>([]);
  const [lots, setLots] = useState<StockLot[]>([]);
  const [activeFilter, setActiveFilter] = useState<InventoryFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [productQuery, setProductQuery] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [skuQuery, setSkuQuery] = useState("");
  const [skuSearch, setSkuSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [values, setValues] = useState({ maHH: "", tenHH: "", donViTinh: "", donGia: "", viTriKe: "", tenDM: "" });
  const [qrValue, setQrValue] = useState("");
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [qrError, setQrError] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [preview, setPreview] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);
  const imageError = imageFile && (imageFile.size === 0 || imageFile.size > 5 * 1024 * 1024)
    ? "Vui lòng chọn ảnh có nội dung và dung lượng tối đa 5 MB."
    : imageFile && !["image/jpeg", "image/png", "image/gif"].includes(imageFile.type)
      ? "Vui lòng chọn ảnh JPG, PNG hoặc GIF." : "";

  useEffect(() => {
    if (!imageFile && imageInput.current) imageInput.current.value = "";
    const url = imageFile && !imageError ? URL.createObjectURL(imageFile) : "";
    setPreview(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [imageFile, imageError]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [products, categories, locations, lots] = await Promise.all([
        apiRequest<Product[]>("/api/hang-hoa"),
        apiRequest<CategoryOption[]>("/api/danh-muc/lua-chon"),
        apiRequest<StorageSlot[]>("/api/vi-tri-kho"),
        apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo"),
      ]);
      setProducts(products);
      setCategories(categories);
      setLocations(locations);
      setLots(lots);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải dữ liệu hàng hóa.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const resetForm = () => {
    setImageFile(null);
    setRemoveImage(false);
    setEditingId(null);
    setQrValue("");
    setQrError("");
    setShowForm(false);
  };

  const startAdd = () => {
    if (role === "employee") return;
    setValues({ maHH: "", tenHH: "", donViTinh: "", donGia: "", viTriKe: "", tenDM: "" });
    setImageFile(null);
    setRemoveImage(false);
    setQrValue("");
    setQrError("");
    setEditingId(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const startEdit = (product: Product) => {
    if (product.maHH === undefined) return;
    setSelectedProduct(null);
    setValues({
      maHH: product.maHH,
      tenHH: product.tenHH,
      donViTinh: product.donViTinh,
      donGia: String(product.donGia),
      viTriKe: product.viTriKe ?? "",
      tenDM: product.tenDM,
    });
    setQrValue(product.maQR ?? "");
    setQrError("");
    setEditingId(product.maHH);
    setImageFile(null);
    setRemoveImage(false);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload: Product = {
      maHH: values.maHH.trim(),
      tenHH: values.tenHH.trim(),
      donViTinh: values.donViTinh,
      donGia: Number(values.donGia),
      soLuongTon: existing?.soLuongTon ?? 0,
      viTriKe: values.viTriKe,
      trangThai: existing?.trangThai ?? "Hoạt động",
      tenDM: values.tenDM,
      maQR: qrValue,
    };

    try {
      const body = new FormData();
      body.append("hangHoa", new Blob([JSON.stringify(payload)], { type: "application/json" }));
      if (imageFile) body.append("anh", imageFile);
      if (removeImage) body.append("xoaAnh", "true");
      const path = editingId === null ? "/api/hang-hoa" : `/api/hang-hoa/${encodeURIComponent(editingId)}`;
      await apiRequest(path, { method: editingId === null ? "POST" : "PUT", body });
      setNotice(editingId === null ? "Đã thêm sản phẩm." : "Đã cập nhật hàng hóa.");
      resetForm();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu hàng hóa.");
    } finally {
      setSaving(false);
    }
  };

  const toggleProductStatus = async (product: Product) => {
    if (product.maHH === undefined) return;
    const nextStatus = product.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Hoạt động";
    if (!window.confirm(`${nextStatus === "Ngừng hoạt động" ? "Ngừng hoạt động" : "Kích hoạt lại"} hàng hóa "${product.tenHH}"?`)) return;
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const updated = await apiRequest<Product>(`/api/hang-hoa/${encodeURIComponent(product.maHH)}/trang-thai`, {
        method: "PATCH",
        body: JSON.stringify({trangThai: nextStatus}),
      });
      const updatedProduct = {...product, ...updated, tenDM: updated.tenDM || product.tenDM};
      setProducts(current => current.map(item => item.maHH === updatedProduct.maHH ? updatedProduct : item));
      setSelectedProduct(current => current?.maHH === updatedProduct.maHH ? updatedProduct : current);
      setNotice(nextStatus === "Ngừng hoạt động" ? "Đã chuyển hàng hóa sang ngừng hoạt động." : "Đã kích hoạt lại hàng hóa.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái hàng hóa.");
    } finally {
      setSaving(false);
    }
  };

  const existing = products.find((product) => product.maHH === editingId);
  const shownImage = preview || (!removeImage && existing?.hinhAnh);
  const productStorageRacks = (product: Product) => {
    const rackNames = new Set<string>();
    const addLocation = (code?: string | null) => {
      if (!code) return;
      const normalizedCode = code.toLocaleUpperCase("vi");
      const slot = locations.find(item => item.maViTriCode.toLocaleUpperCase("vi") === normalizedCode);
      const rack = slot?.maKe
        ?? locations.find(item => item.maKe.toLocaleUpperCase("vi") === normalizedCode)?.maKe
        ?? /^(.*)-T\d+-\d+$/i.exec(code)?.[1]
        ?? code;
      rackNames.add(rack);
    };
    const activeLots = product.maHH
      ? lots.filter(lot => lot.maHH === product.maHH && lot.conLai > 0)
      : [];
    activeLots.forEach(lot => addLocation(lot.viTri));
    const trackedQuantity = activeLots.reduce((total, lot) => total + lot.conLai, 0);
    if (product.soLuongTon > trackedQuantity) addLocation(product.viTriKe);
    return [...rackNames].sort((first, second) => first.localeCompare(second, "vi", { numeric: true })).join(", ") || "—";
  };
  const { expiring, overCapacity } = inventoryAlertSets(products, lots, locations);
  const matchesFilter = (product: Product, filter: InventoryFilter) => {
    if (filter === "all") return true;
    if (filter === "low") return product.soLuongTon > 0 && product.soLuongTon <= 5;
    if (filter === "expiry") return product.maHH !== undefined && expiring.has(product.maHH);
    if (filter === "over") return product.maHH !== undefined && overCapacity.has(product.maHH);
    return product.soLuongTon === 0;
  };
  const searchTerm = normalizeSearch(productSearch);
  const skuTerm = normalizeSearch(skuSearch);
  const searchedProducts = products.filter(product =>
    normalizeSearch(product.tenHH).includes(searchTerm)
      && normalizeSearch(product.maHH ?? "").includes(skuTerm)
      && (!categoryFilter || String(product.maDM ?? "") === categoryFilter));
  const filters: { id: InventoryFilter; label: string; icon: string; count: number }[] = [
    { id: "all", label: "Tất cả", icon: "", count: searchedProducts.length },
    { id: "low", label: "Sắp hết hàng", icon: "⚠", count: searchedProducts.filter((product) => matchesFilter(product, "low")).length },
    { id: "expiry", label: "Sắp hết hạn", icon: "⌛", count: searchedProducts.filter((product) => matchesFilter(product, "expiry")).length },
    { id: "over", label: "Vượt ngưỡng tối đa", icon: "●", count: searchedProducts.filter((product) => matchesFilter(product, "over")).length },
    { id: "out", label: "Hết hàng", icon: "●", count: searchedProducts.filter((product) => matchesFilter(product, "out")).length },
  ];
  const filteredProducts = searchedProducts.filter((product) => matchesFilter(product, activeFilter));
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / 10));
  const safePage = Math.min(currentPage, pageCount);
  const visibleProducts = filteredProducts.slice((safePage - 1) * 10, safePage * 10);
  const originalCategoryName = editingId === null ? undefined : products.find((product) => product.maHH === editingId)?.tenDM;

  return (
    <section className="workspace-page">
      {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`} role={error ? "alert" : "status"}>{error || notice}</div>}
      <section className="panel data-panel">
        <div className="panel-heading">
          <div><h2>Danh sách hàng hóa</h2><p>{loading ? "Đang tải..." : `${products.length} sản phẩm`}</p></div>
          <div className="row-actions">
            {role !== "employee" && <button type="button" className="button button-secondary" onClick={startAdd} disabled={saving}>+ Thêm sản phẩm</button>}
          </div>
        </div>
        <form className="inventory-search-toolbar" onSubmit={event => {
          event.preventDefault();
          setProductSearch(productQuery.trim());
          setSkuSearch(skuQuery.trim());
          setCurrentPage(1);
        }}>
          <label className="field"><span>Tìm theo tên hàng hóa</span><input type="search" value={productQuery}
            placeholder="Nhập tên hàng hóa" onChange={event => setProductQuery(event.target.value)} /></label>
          <label className="field"><span>Tìm theo mã SKU</span><input type="search" value={skuQuery}
            placeholder="Nhập mã SKU" onChange={event => setSkuQuery(event.target.value)} /></label>
          <label className="field"><span>Lọc theo danh mục</span><select value={categoryFilter}
            onChange={event => { setCategoryFilter(event.target.value); setCurrentPage(1); }}>
            <option value="">Tất cả danh mục</option>
            {categories.map(category => <option key={category.maDM} value={category.maDM}>{category.tenDM}</option>)}
          </select></label>
          <button type="submit" className="button button-primary">Tìm kiếm</button>
        </form>
        <div className="inventory-filter-list" role="group" aria-label="Lọc hàng hóa theo tình trạng tồn kho">
          {filters.map((filter) => <button key={filter.id} type="button"
            className={`inventory-filter inventory-filter-${filter.id}${activeFilter === filter.id ? " inventory-filter-active" : ""}`}
            aria-pressed={activeFilter === filter.id}
            onClick={() => { setActiveFilter(filter.id); setCurrentPage(1); }}>
            {filter.icon && <span className="inventory-filter-icon" aria-hidden="true">{filter.icon}</span>}
            <span>{filter.label}</span><strong>{loading ? "…" : filter.count}</strong>
          </button>)}
        </div>
        <p className="inventory-filter-note">Sắp hết hàng: còn 1–5 sản phẩm · Sắp hết hạn: lô còn hàng hết hạn trong {EXPIRY_WARNING_DAYS} ngày hoặc đã hết hạn · Vượt ngưỡng: số hàng tại ô kệ lớn hơn sức chứa.</p>
        {loading ? <div className="loading-state">Đang tải...</div> : products.length === 0 ? (
          <EmptyState message="Chưa có hàng hóa." />
        ) : filteredProducts.length === 0 ? (
          <EmptyState message={searchedProducts.length === 0 ? "Không tìm thấy hàng hóa phù hợp với tên, mã SKU hoặc danh mục." : "Không có hàng hóa thuộc tình trạng đã chọn."} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Mã</th><th>Tên hàng hóa</th><th>Đơn giá</th><th>Tồn kho</th><th>Tình trạng tồn</th><th>Danh mục</th><th>Vị trí</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>{visibleProducts.map((product) => (
                <tr key={product.maHH} className="inventory-product-row" tabIndex={0}
                  aria-label={`Xem chi tiết hàng hóa ${product.tenHH}`}
                  onClick={() => setSelectedProduct(product)}
                  onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); setSelectedProduct(product); } }}>
                  <td>{product.maHH}</td><td className="inventory-product-cell">
                    <span className="inventory-product-open">
                      {product.hinhAnh && <img className="product-thumbnail" src={product.hinhAnh} alt="" loading="lazy" />}
                      <span>{product.tenHH}</span>
                    </span></td><td>{product.donGia}</td>
                  <td>{product.soLuongTon}</td><td><div className="inventory-status-list">
                    {product.soLuongTon === 0 ? <span className="inventory-status out">Hết hàng</span> : product.soLuongTon <= 5 ? <span className="inventory-status low">Sắp hết hàng</span> : null}
                    {product.maHH && expiring.has(product.maHH) && <span className="inventory-status expiry">Sắp hết hạn</span>}
                    {product.maHH && overCapacity.has(product.maHH) && <span className="inventory-status over">Vượt sức chứa</span>}
                    {product.soLuongTon > 5 && !expiring.has(product.maHH ?? "") && !overCapacity.has(product.maHH ?? "") && <span className="inventory-status normal">Còn hàng</span>}
                  </div></td><td>{product.tenDM}</td><td>{productStorageRacks(product)}</td><td>{product.trangThai}</td>
                  <td><div className="row-actions">
                    <button type="button" className="text-button" disabled={saving} onClick={(event) => { event.stopPropagation(); startEdit(product); }}>Sửa</button>
                    <button type="button" className={`text-button${product.trangThai === "Hoạt động" ? " text-danger" : ""}`} disabled={saving}
                      onClick={(event) => { event.stopPropagation(); void toggleProductStatus(product); }}>{product.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Kích hoạt"}</button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {pageCount > 1 && <div className="pagination">
          <button type="button" className="button button-secondary" disabled={safePage === 1} onClick={() => setCurrentPage((page) => page - 1)}>Trước</button>
          <span>Trang {safePage} / {pageCount}</span>
          <button type="button" className="button button-secondary" disabled={safePage === pageCount} onClick={() => setCurrentPage((page) => page + 1)}>Sau</button>
        </div>}
      </section>
      {selectedProduct && <div className="inventory-form-backdrop" onMouseDown={event => {
        if (event.target === event.currentTarget) setSelectedProduct(null);
      }}>
        <section className="panel inventory-detail-panel" role="dialog" aria-modal="true" aria-labelledby="inventory-detail-title">
          <div className="panel-heading">
            <div><h2 id="inventory-detail-title">Chi tiết hàng hóa</h2></div>
            <button type="button" className="text-button" onClick={() => setSelectedProduct(null)}>Đóng</button>
          </div>
          <div className="inventory-detail-content">
            {selectedProduct.hinhAnh
              ? <img className="inventory-detail-image" src={selectedProduct.hinhAnh} alt={`Ảnh ${selectedProduct.tenHH}`} />
              : <div className="inventory-detail-image inventory-detail-image-empty">Chưa có hình ảnh</div>}
            <dl className="inventory-detail-fields">
              <div><dt>Tên hàng hóa</dt><dd>{selectedProduct.tenHH}</dd></div>
              <div><dt>Mã hàng hóa</dt><dd>{selectedProduct.maHH || "—"}</dd></div>
              <div><dt>Danh mục</dt><dd>{selectedProduct.tenDM || "—"}</dd></div>
              <div><dt>Đơn vị tính</dt><dd>{selectedProduct.donViTinh || "—"}</dd></div>
              <div><dt>Đơn giá</dt><dd>{selectedProduct.donGia}</dd></div>
              <div><dt>Tồn kho</dt><dd>{selectedProduct.soLuongTon}</dd></div>
              <div><dt>Vị trí</dt><dd>{productStorageRacks(selectedProduct)}</dd></div>
              <div><dt>Trạng thái</dt><dd>{selectedProduct.trangThai}</dd></div>
            </dl>
          </div>
          {selectedProduct.maQR && <section className="inventory-detail-qr">
            <h3>QR đã lưu</h3>
            <QRCodeSVG value={selectedProduct.maQR} size={256} level="M" includeMargin />
            <details>
              <summary>Xem nội dung QR</summary>
              <code>{selectedProduct.maQR}</code>
            </details>
          </section>}
          <div className="wms-actions">
            <button type="button" className="button button-secondary" onClick={() => startEdit(selectedProduct)}>Sửa thông tin</button>
            <button type="button" className="button button-primary" onClick={() => setSelectedProduct(null)}>Đóng</button>
          </div>
        </section>
      </div>}
      {showForm && <div className="inventory-form-backdrop">
      <section className="panel form-panel inventory-form-panel" role="dialog" aria-modal="true" aria-labelledby="inventory-form-title" onKeyDown={(event) => { if (event.key === "Escape" && !saving) resetForm(); }}>
        <div className="panel-heading">
          <div><h2 id="inventory-form-title">{editingId === null ? "Thêm sản phẩm" : "Cập nhật hàng hóa"}</h2></div>
          <button type="button" className="text-button" disabled={saving} onClick={resetForm}>Đóng</button>
        </div>
        <form className="form-grid" onSubmit={(event) => void submit(event)}>
          <label className="field">
            <span>Mã hàng hóa (SKU)</span>
            <input maxLength={128} readOnly={editingId !== null} placeholder="Ví dụ: MT-MTA (để trống để tự tạo)" value={values.maHH} onChange={event => setValues({ ...values, maHH: event.target.value })} />
          </label>
          <label className="field">
            <span>Tên hàng hóa *</span>
            <input autoFocus required maxLength={100} value={values.tenHH} onChange={(event) => setValues((current) => ({ ...current, tenHH: event.target.value }))} />
          </label>
          <label className="field">
            <span>Đơn vị tính *</span>
            <select required value={values.donViTinh} onChange={(event) => setValues((current) => ({ ...current, donViTinh: event.target.value }))}>
              <option value="">Chọn đơn vị tính</option>
              {["Cái", "Chiếc", "Bộ", "Hộp", "Thùng", "Gói", "Chai", "Lít", "Kg", "Mét", "Cuộn"].map((unit) => <option key={unit} value={unit}>{unit}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Đơn giá *</span>
            <input type="number" min="0" step="any" required value={values.donGia} onChange={(event) => setValues((current) => ({ ...current, donGia: event.target.value }))} />
          </label>
          <label className="field">
            <span>Danh mục *</span>
            <select required value={values.tenDM} onChange={(event) => setValues((current) => ({ ...current, tenDM: event.target.value }))}>
              <option value="">Chọn danh mục</option>
              {originalCategoryName && !categories.some(({ tenDM }) => tenDM === originalCategoryName) && (
                <option value={originalCategoryName}>{originalCategoryName} — ngừng hoạt động</option>
              )}
              {categories.map(({ maDM, tenDM }) => <option key={maDM} value={tenDM}>{tenDM}</option>)}
            </select>
          </label>
          <div className="field">
            <label htmlFor="product-image">Hình ảnh</label>
            <input id="product-image" type="file" accept="image/jpeg,image/png,image/gif" ref={imageInput}
              disabled={saving} aria-describedby="product-image-help" aria-invalid={!!imageError}
              onChange={event => { setImageFile(event.target.files?.[0] ?? null); setRemoveImage(false); }} />
            <small id="product-image-help">{imageError || "JPG, PNG hoặc GIF, tối đa 5 MB."}</small>
            {shownImage && <img className="product-preview" src={shownImage} alt="Ảnh hàng hóa" />}
            {imageFile && <button className="text-button" type="button" disabled={saving}
              onClick={() => setImageFile(null)}>Bỏ tệp đã chọn</button>}
            {!imageFile && existing?.hinhAnh && <button className="text-button" type="button" disabled={saving}
              onClick={() => setRemoveImage(!removeImage)}>{removeImage ? "Giữ lại ảnh" : "Gỡ ảnh"}</button>}
          </div>
          <div className="field form-span">
            <label htmlFor="product-qr">Mã QR (không bắt buộc)</label>
            <textarea id="product-qr" rows={3} maxLength={700} value={qrValue} disabled={saving}
              aria-invalid={Boolean(qrError)}
              placeholder="Quét QR hoặc dán nội dung mã vào đây"
              onChange={event => { setQrValue(event.target.value); setQrError(""); }} />
            <small>{qrError || "Mã QR sẽ được lưu cùng sản phẩm và hiển thị trong popup chi tiết."}</small>
            <div className="row-actions">
              <button type="button" className="button button-secondary" disabled={saving} onClick={() => { setQrError(""); setQrScannerOpen(true); }}>Quét QR</button>
              {qrValue && <button type="button" className="text-button" disabled={saving} onClick={() => { setQrValue(""); setQrError(""); }}>Bỏ mã QR</button>}
            </div>
          </div>
          <div className="form-span inventory-form-actions">
            <button type="button" className="button button-secondary" disabled={saving} onClick={resetForm}>Hủy</button>
            <button className="button button-primary" disabled={saving || !!imageError || !!qrError || qrValue.length > 700}>{saving ? "Đang lưu..." : editingId === null ? "Thêm sản phẩm" : "Lưu thay đổi"}</button>
          </div>
        </form>
      </section></div>}
      {qrScannerOpen && <QRScanner onDetected={value => {
        if (value.length > 700) {
          setQrError("Nội dung QR không được vượt quá 700 ký tự.");
          return;
        }
        setQrValue(value);
        setQrError("");
      }} onClose={() => setQrScannerOpen(false)} />}
    </section>
  );
}

const suppliersDirectory: DirectoryConfig<Supplier> = {
  noun: "nhà cung cấp",
  endpoint: "/api/nha-cung-cap",
  getId: (supplier) => supplier.maNCC,
  getName: (supplier) => supplier.tenNCC,
  getStatus: (supplier) => supplier.trangThai,
  fields: [
    { name: "tenNCC", label: "Tên nhà cung cấp", type: "text", maxLength: 100, required: true },
    { name: "soDienThoai", label: "Số điện thoại", type: "tel", maxLength: 20, required: true },
    { name: "email", label: "Email", type: "email", maxLength: 100, required: true },
    { name: "diaChi", label: "Địa chỉ", type: "text", maxLength: 200, required: true },
  ],
  columns: [
    { key: "tenNCC", label: "Tên nhà cung cấp" },
    { key: "soDienThoai", label: "Điện thoại" },
    { key: "email", label: "Email" },
    { key: "diaChi", label: "Địa chỉ" },
  ],
};

const customersDirectory: DirectoryConfig<Customer> = {
  noun: "khách hàng",
  endpoint: "/api/khach-hang",
  getId: (customer) => customer.maKH,
  getName: (customer) => customer.hoTen,
  getStatus: (customer) => customer.trangThai,
  fields: [
    { name: "hoTen", label: "Họ tên khách hàng", type: "text", maxLength: 30, required: true },
    { name: "soDienThoai", label: "Số điện thoại", type: "tel", maxLength: 20, required: true },
    { name: "email", label: "Email", type: "email", maxLength: 100, required: true },
    { name: "diaChi", label: "Địa chỉ", type: "text", maxLength: 200, required: true },
  ],
  columns: [
    { key: "hoTen", label: "Họ tên" },
    { key: "soDienThoai", label: "Điện thoại" },
    { key: "email", label: "Email" },
    { key: "diaChi", label: "Địa chỉ" },
  ],
};

function PartnersPage() {
  const [selected, setSelected] = useState<"suppliers" | "customers">("suppliers");
  return <section className="workspace-page">
    <div className="tabs" role="tablist" aria-label="Loại đối tác">
      <button role="tab" aria-selected={selected === "suppliers"} className={selected === "suppliers" ? "tab-active" : ""} onClick={() => setSelected("suppliers")}>Nhà cung cấp</button>
      <button role="tab" aria-selected={selected === "customers"} className={selected === "customers" ? "tab-active" : ""} onClick={() => setSelected("customers")}>Khách hàng</button>
    </div>
    {selected === "suppliers"
      ? <DirectoryList key="suppliers" config={suppliersDirectory} />
      : <DirectoryList key="customers" config={customersDirectory} />}
  </section>;
}
