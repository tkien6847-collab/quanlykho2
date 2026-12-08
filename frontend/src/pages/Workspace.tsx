import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import CategoryPage from "./CategoryPage";
import AuditLogsPage from "./AuditLogsPage";
import DirectoryList, { type DirectoryConfig } from "../components/DirectoryList";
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
} from "../types";

interface WorkspaceProps {
  page: PageId;
  role: Role;
  employeeId: number;
  onNavigate: (page: PageId) => void;
}

function PageHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="page-heading">
      <div>
        <div className="breadcrumb">Kho hàng <span>/</span> Workspace</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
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
  return <section className="workspace-page"><PageHeading title="Quản lý tài khoản" description=""/>{(error||notice)&&<div className={`alert ${error?'alert-error':'alert-success'}`}>{error||notice}</div>}
    <section className="panel data-panel account-list-panel"><div className="account-toolbar"><h2>Danh sách tài khoản</h2><div className="account-tools"><label className="account-search"><span>⌕</span><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Tìm theo tên" /></label><select className="account-filter-select" aria-label="Lọc tài khoản theo trạng thái" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option><option value="Hoạt động">Hoạt động</option><option value="Ngừng hoạt động">Ngừng hoạt động</option></select><button type="button" className="button button-primary" onClick={openAccountForm}>+ Tạo tài khoản</button></div></div>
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
          <thead><tr><th scope="col">STT</th><th>Họ tên</th><th>Vai trò</th><th>Thông tin liên lạc</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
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
    <div className="section-title"><div><h2>Chức năng</h2></div><span className="role-pill">{roleName}</span></div>
    <div className="feature-grid">{cards[role].map((card,index)=><button className="feature-card" key={card.page} onClick={()=>onNavigate(card.page)}><span className={`feature-icon feature-icon-${index%4}`}>{card.icon}</span><span className="feature-arrow">↗</span><strong>{card.title}</strong><span>{card.description}</span></button>)}</div>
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
    <PageHeading title="Thống kê & báo cáo" description="Theo dõi lượng hàng nhập, xuất và biến động tồn kho." />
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
    <PageHeading title="Quản lý nhập xuất" description="Chọn tab để xem danh sách phiếu cần duyệt." />
    <div className="tabs inventory-tabs" role="tablist" aria-label="Loại phiếu cần duyệt">
      <button type="button" role="tab" aria-selected={activeTab === "inbound"} className={activeTab === "inbound" ? "tab-active" : ""} onClick={() => setActiveTab("inbound")}>Duyệt nhập</button>
      <button type="button" role="tab" aria-selected={activeTab === "outbound"} className={activeTab === "outbound" ? "tab-active" : ""} onClick={() => setActiveTab("outbound")}>Duyệt xuất</button>
    </div>
    {activeTab === "inbound"
      ? <DocumentPage key="approve-inbound" kind="inbound" approval showHeading={false} />
      : <DocumentPage key="approve-outbound" kind="outbound" approval showHeading={false} />}
  </section>;
}

function StoragePage({ canManage }: { canManage: boolean }) {
  const [slots, setSlots] = useState<StorageSlot[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedRack, setSelectedRack] = useState("");
  const [selectedSlotCode, setSelectedSlotCode] = useState<string | null>(null);
  const [destination, setDestination] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [newRack, setNewRack] = useState("");
  const [rackPage, setRackPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [slotData, productData, lots] = await Promise.all([
        apiRequest<StorageSlot[]>("/api/vi-tri-kho"),
        apiRequest<Product[]>("/api/hang-hoa"),
        apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo"),
      ]);
      setSlots(slotData);
      const placed = productData.flatMap(product => {
        const balances = new Map<string, number>();
        if (product.viTriKe) balances.set(product.viTriKe, 0);
        for (const lot of lots.filter(l => l.maHH === product.maHH && l.viTri)) {
          balances.set(lot.viTri, (balances.get(lot.viTri) ?? 0) + lot.conLai);
        }
        return Array.from(balances, ([viTriKe, soLuongTon]) => ({ ...product, viTriKe, soLuongTon }));
      });
      setProducts(placed);
      if (!slotData.some(slot => slot.maKe === selectedRack)) setSelectedRack(slotData[0]?.maKe ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải sơ đồ kho.");
    } finally {
      setLoading(false);
    }
  }, [selectedRack]);
  useEffect(() => { void load(); }, [load]);

  const racks = [...new Set(slots.map(slot => slot.maKe))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const pageCount = Math.max(1, Math.ceil(racks.length / 5));
  const visibleRacks = racks.slice((rackPage - 1) * 5, rackPage * 5);
  const rackSlots = slots.filter(slot => slot.maKe === selectedRack);
  const selectedSlot = slots.find(slot => slot.maViTriCode === selectedSlotCode) ?? null;
  const slotProducts = selectedSlot ? products.filter(product => product.viTriKe?.toLocaleUpperCase("vi") === selectedSlot.maViTriCode.toLocaleUpperCase("vi")) : [];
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

  const createRack = async () => {
    const maKe = newRack.trim();
    if (!maKe) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const created = await apiRequest<StorageSlot[]>("/api/vi-tri-kho/day-ke", {
        method: "POST", body: JSON.stringify({ maKe }),
      });
      setNewRack("");
      await load();
      setSelectedRack(created[0]?.maKe ?? maKe.toUpperCase());
      setSelectedSlotCode(null);
      setRackPage(Math.ceil((racks.length + 1) / 5));
      setNotice(`Đã tạo dãy kệ ${maKe.toUpperCase()} với 4 tầng, mỗi tầng 5 ô.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo dãy kệ.");
    } finally { setSaving(false); }
  };

  const deleteRack = async (rack: string) => {
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest<void>(`/api/vi-tri-kho/day-ke/${encodeURIComponent(rack)}`, { method: "DELETE" });
      if (selectedRack === rack) { setSelectedSlotCode(null); setSelectedRack(""); }
      setNotice(`Đã xóa dãy kệ ${rack}.`);
      await load();
      setRackPage(page => Math.min(page, Math.max(1, Math.ceil((racks.length - 1) / 5))));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa dãy kệ.");
    } finally { setSaving(false); }
  };

  const occupancy = (slot: StorageSlot) => products
    .filter(product => product.viTriKe?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi"))
    .reduce((sum, product) => sum + (product.soLuongTon ?? 0), 0);

  return <section className="workspace-page">
    <PageHeading title="Vị trí lưu trữ" description="Chọn dãy kệ để xem sơ đồ tầng, sức chứa và hàng hóa đang lưu." />
    {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`} role={error ? "alert" : "status"}>{error || notice}</div>}
    <section className="storage-layout">
      <aside className="panel storage-rack-list">
        <div className="panel-heading"><div><h2>Danh sách dãy kệ</h2><p>{racks.length} dãy trong kho</p></div></div>
        {canManage && <div className="storage-create-rack"><label className="field"><span>Thêm dãy kệ</span><input value={newRack} onChange={event => setNewRack(event.target.value)} placeholder="Ví dụ: A1" maxLength={20} onKeyDown={event => { if (event.key === "Enter") void createRack(); }} /></label><button type="button" className="button button-primary" onClick={() => void createRack()} disabled={!newRack.trim() || saving}>{saving ? "Đang lưu..." : "Lưu"}</button></div>}
        {loading ? <div className="loading-state">Đang tải...</div> : visibleRacks.map(rack => {
          const rackRows = slots.filter(slot => slot.maKe === rack);
          const capacity = rackRows.reduce((sum, slot) => sum + slot.sucChua, 0);
          const quantity = rackRows.reduce((sum, slot) => sum + occupancy(slot), 0);
          const percent = capacity ? Math.min(100, Math.round(quantity / capacity * 100)) : 0;
          return <div key={rack} className={`storage-rack-item ${selectedRack === rack ? "storage-rack-active" : ""}`}>
            <button type="button" className="storage-rack-select" onClick={() => { setSelectedRack(rack); setSelectedSlotCode(null); }}>
              <span><strong>Kệ {rack}</strong><small>{percent}%</small></span><i><b style={{ width: `${percent}%` }} /></i>
            </button>
            {canManage && <button type="button" className="storage-rack-delete" disabled={saving} aria-label={`Xóa kệ ${rack}`} onClick={() => void deleteRack(rack)}>Xóa</button>}
          </div>;
        })}
        {!loading && racks.length > 0 && <div className="storage-pagination"><button type="button" className="button button-secondary" disabled={rackPage <= 1} onClick={() => setRackPage(page => page - 1)}>Trước</button><span>Trang {rackPage}/{pageCount}</span><button type="button" className="button button-secondary" disabled={rackPage >= pageCount} onClick={() => setRackPage(page => page + 1)}>Sau</button></div>}
      </aside>

      <div className="storage-main">
        <section className="panel data-panel storage-map-panel">
          <div className="panel-heading"><div><h2>Sơ đồ kệ {selectedRack}{rackSlots[0] ? ` (${rackSlots[0].khuVuc})` : ""}</h2><p>Chọn một ô để xem hàng hóa và chuyển vị trí.</p></div><button type="button" className="button button-secondary" onClick={() => void load()} disabled={loading}>Làm mới</button></div>
          {loading ? <div className="loading-state">Đang tải sơ đồ...</div> : [4, 3, 2, 1].map(level => {
            const levelSlots = rackSlots.filter(slot => slot.tang === level).sort((a, b) => a.viTriO - b.viTriO);
            return <div className="storage-level-row" key={level}><strong className="storage-level-label">Tầng {level}</strong><div className="storage-bin-grid">{Array.from({ length: 5 }, (_, index) => levelSlots.find(slot => slot.viTriO === index + 1)).map((slot, index) => {
              if (!slot) return <div className="storage-bin storage-bin-missing" key={`${selectedRack}-${level}-${index + 1}`}><strong>{selectedRack}-T{level}-{String(index + 1).padStart(2, "0")}</strong><span>0/50</span><small>Ô chưa khởi tạo</small></div>;
              const quantity = occupancy(slot);
              const percent = slot.sucChua ? Math.min(100, Math.round(quantity / slot.sucChua * 100)) : 0;
              const status = quantity === 0 ? "empty" : percent >= 100 ? "full" : percent >= 80 ? "near" : "normal";
              return <button type="button" key={slot.maViTri} className={`storage-bin storage-bin-${status} ${selectedSlotCode === slot.maViTriCode ? "storage-bin-selected" : ""}`} onClick={() => { setSelectedSlotCode(slot.maViTriCode); setDestination(""); }}>
                <strong>{slot.maViTriCode}</strong><span>{quantity}/{slot.sucChua} sản phẩm</span><small>{slotProductsCount(products, slot.maViTriCode)} mã hàng</small><i><b style={{ width: `${percent}%` }} /></i>
              </button>;
            })}</div></div>;
          })}
          <div className="storage-legend"><span><i className="legend-empty"/>Trống</span><span><i className="legend-normal"/>Bình thường</span><span><i className="legend-near"/>Sắp đầy</span><span><i className="legend-full"/>Đầy</span></div>
        </section>

        {selectedSlot && <section className="panel data-panel storage-details">
          <div className="panel-heading"><div><h2>Chi tiết ô vị trí: {selectedSlot.maViTriCode}</h2><p>Khu {selectedSlot.khuVuc} · tầng {selectedSlot.tang} · ô {selectedSlot.viTriO} · sức chứa {selectedSlot.sucChua}</p></div><button type="button" className="text-button" onClick={() => setSelectedSlotCode(null)}>Đóng</button></div>
          {slotProducts.length ? <>
            <div className="table-wrap"><table><thead><tr><th>Mã hàng</th><th>Tên hàng hóa</th><th>Số lượng</th><th>Danh mục</th></tr></thead><tbody>{slotProducts.map(product => <tr key={product.maHH}><td>#{product.maHH}</td><td>{product.tenHH}</td><td>{product.soLuongTon} {product.donViTinh}</td><td>{product.tenDM}</td></tr>)}</tbody></table></div>
            {canManage && slotProducts.map(product => <div className="storage-move-row" key={`move-${product.maHH}`}><label className="field"><span>Chuyển sản phẩm sang vị trí</span><select value={destination} onChange={event => setDestination(event.target.value)}><option value="">Chọn vị trí còn trống</option>{slots.filter(slot => !products.some(item => item.maHH !== product.maHH && item.viTriKe?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi")) && slot.maViTriCode !== product.viTriKe).map(slot => <option key={slot.maViTri} value={slot.maViTriCode}>{slot.maViTriCode} · sức chứa {slot.sucChua}</option>)}</select></label><button type="button" className="button button-primary" disabled={!destination || saving} onClick={() => void moveProduct(product)}>{saving ? "Đang chuyển..." : "Chuyển vị trí"}</button></div>)}
          </> : <EmptyState message="Ô kệ này hiện chưa có sản phẩm." />}
        </section>}
      </div>
    </section>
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
  return <InventoryPage />;
}

function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [locations, setLocations] = useState<StorageSlot[]>([]);
  const [lots, setLots] = useState<StockLot[]>([]);
  const [activeFilter, setActiveFilter] = useState<InventoryFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [values, setValues] = useState({ maHH: "", tenHH: "", donViTinh: "", donGia: "", viTriKe: "", tenDM: "" });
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
    setShowForm(false);
  };

  const startAdd = () => {
    setValues({ maHH: "", tenHH: "", donViTinh: "", donGia: "", viTriKe: "", tenDM: "" });
    setImageFile(null);
    setRemoveImage(false);
    setEditingId(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const startEdit = (product: Product) => {
    if (product.maHH === undefined) return;
    setValues({
      maHH: product.maHH,
      tenHH: product.tenHH,
      donViTinh: product.donViTinh,
      donGia: String(product.donGia),
      viTriKe: product.viTriKe ?? "",
      tenDM: product.tenDM,
    });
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

  const remove = async (product: Product) => {
    if (product.maHH === undefined || !window.confirm(`Xóa hàng hóa "${product.tenHH}"?`)) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/hang-hoa/${encodeURIComponent(product.maHH)}`, { method: "DELETE" });
      setNotice("Đã xóa hàng hóa.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa hàng hóa.");
    }
  };

  const existing = products.find((product) => product.maHH === editingId);
  const shownImage = preview || (!removeImage && existing?.hinhAnh);
  const selectedLocationOccupied = products.some((product) =>
    product.maHH !== editingId && product.viTriKe?.toLocaleUpperCase("vi") === values.viTriKe.toLocaleUpperCase("vi")
  );
  const { expiring, overCapacity } = inventoryAlertSets(products, lots, locations);
  const matchesFilter = (product: Product, filter: InventoryFilter) => {
    if (filter === "all") return true;
    if (filter === "low") return product.soLuongTon > 0 && product.soLuongTon <= 5;
    if (filter === "expiry") return product.maHH !== undefined && expiring.has(product.maHH);
    if (filter === "over") return product.maHH !== undefined && overCapacity.has(product.maHH);
    return product.soLuongTon === 0;
  };
  const filters: { id: InventoryFilter; label: string; icon: string; count: number }[] = [
    { id: "all", label: "Tất cả", icon: "", count: products.length },
    { id: "low", label: "Sắp hết hàng", icon: "⚠", count: products.filter((product) => matchesFilter(product, "low")).length },
    { id: "expiry", label: "Sắp hết hạn", icon: "⌛", count: products.filter((product) => matchesFilter(product, "expiry")).length },
    { id: "over", label: "Vượt ngưỡng tối đa", icon: "●", count: products.filter((product) => matchesFilter(product, "over")).length },
    { id: "out", label: "Hết hàng", icon: "●", count: products.filter((product) => matchesFilter(product, "out")).length },
  ];
  const filteredProducts = products.filter((product) => matchesFilter(product, activeFilter));
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / 10));
  const safePage = Math.min(currentPage, pageCount);
  const visibleProducts = filteredProducts.slice((safePage - 1) * 10, safePage * 10);
  const originalCategoryName = editingId === null ? undefined : products.find((product) => product.maHH === editingId)?.tenDM;

  return (
    <section className="workspace-page">
      <PageHeading title="Quản lý hàng hóa" description="Xem danh sách và thêm sản phẩm." />
      {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`} role={error ? "alert" : "status"}>{error || notice}</div>}
      <section className="panel data-panel">
        <div className="panel-heading">
          <div><h2>Danh sách hàng hóa</h2><p>{loading ? "Đang tải..." : `${products.length} sản phẩm`}</p></div>
          <div className="row-actions">
            <button type="button" className="button button-secondary" onClick={startAdd} disabled={saving}>+ Thêm sản phẩm</button>
          </div>
        </div>
        <div className="inventory-filter-list" role="group" aria-label="Lọc hàng hóa theo tình trạng tồn kho">
          {filters.map((filter) => <button key={filter.id} type="button"
            className={`inventory-filter !bg-transparent inventory-filter-${filter.id}${activeFilter === filter.id ? " inventory-filter-active" : ""}`}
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
          <EmptyState message="Không có hàng hóa thuộc tình trạng đã chọn." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Mã</th><th>Tên hàng hóa</th><th>Đơn vị</th><th>Đơn giá</th><th>Tồn kho</th><th>Tình trạng tồn</th><th>Danh mục</th><th>Vị trí</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>{visibleProducts.map((product) => (
                <tr key={product.maHH}>
                  <td>#{product.maHH}</td><td>{product.hinhAnh && <img className="product-thumbnail" src={product.hinhAnh} alt="" loading="lazy" />} {product.tenHH}</td><td>{product.donViTinh}</td><td>{product.donGia}</td>
                  <td>{product.soLuongTon}</td><td><div className="inventory-status-list">
                    {product.soLuongTon === 0 ? <span className="inventory-status out">Hết hàng</span> : product.soLuongTon <= 5 ? <span className="inventory-status low">Sắp hết hàng</span> : null}
                    {product.maHH && expiring.has(product.maHH) && <span className="inventory-status expiry">Sắp hết hạn</span>}
                    {product.maHH && overCapacity.has(product.maHH) && <span className="inventory-status over">Vượt sức chứa</span>}
                    {product.soLuongTon > 5 && !expiring.has(product.maHH ?? "") && !overCapacity.has(product.maHH ?? "") && <span className="inventory-status normal">Còn hàng</span>}
                  </div></td><td>{product.tenDM}</td><td>{product.viTriKe || "—"}</td><td>{product.trangThai}</td>
                  <td><div className="row-actions">
                    <button type="button" className="text-button" disabled={saving} onClick={() => startEdit(product)}>Sửa</button>
                    <button type="button" className="text-button text-danger" disabled={saving} onClick={() => void remove(product)}>Xóa</button>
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
          <label className="field">
            <span>Vị trí kệ *</span>
            <select required value={values.viTriKe} onChange={(event) => setValues((current) => ({ ...current, viTriKe: event.target.value }))}>
              <option value="">Chọn vị trí</option>
              {locations.map((location) => {
                const locationCode = location.maViTriCode;
                const occupied = products.some((product) =>
                  product.viTriKe?.toLocaleUpperCase("vi") === locationCode.toLocaleUpperCase("vi")
                  && product.maHH !== editingId
                );
                return <option key={location.maViTri} value={locationCode} disabled={occupied}>{locationCode} — {occupied ? "Đã có sản phẩm" : "Trống"}</option>;
              })}
            </select>
            {values.viTriKe && <small className={selectedLocationOccupied ? "location-occupied" : "location-empty"}>
              {selectedLocationOccupied ? "Đã có sản phẩm" : "Trống"}
            </small>}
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
          <div className="form-span inventory-form-actions">
            <button type="button" className="button button-secondary" disabled={saving} onClick={resetForm}>Hủy</button>
            <button className="button button-primary" disabled={saving || !!imageError}>{saving ? "Đang lưu..." : editingId === null ? "Thêm sản phẩm" : "Lưu thay đổi"}</button>
          </div>
        </form>
      </section></div>}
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
    <div className="page-heading"><h1>Nhà cung cấp / Khách hàng</h1></div>
    <div className="tabs" role="tablist" aria-label="Loại đối tác">
      <button role="tab" aria-selected={selected === "suppliers"} className={selected === "suppliers" ? "tab-active" : ""} onClick={() => setSelected("suppliers")}>Nhà cung cấp</button>
      <button role="tab" aria-selected={selected === "customers"} className={selected === "customers" ? "tab-active" : ""} onClick={() => setSelected("customers")}>Khách hàng</button>
    </div>
    {selected === "suppliers"
      ? <DirectoryList key="suppliers" config={suppliersDirectory} />
      : <DirectoryList key="customers" config={customersDirectory} />}
  </section>;
}
