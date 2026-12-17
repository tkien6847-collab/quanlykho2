import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import { normalizeSearch } from "../utils/search";
import type { Account } from "../types";

export const emptyNewAccount = {
  hoTen: "",
  tenDangNhap: "",
  email: "",
  soDienThoai: "",
  vaiTro: "",
};

export const accountsPerPage = 7;

export type AccountRoleFilter = "all" | "admin" | "manager" | "employee";

export function matchesAccountRoleFilter(roleName: string, filter: AccountRoleFilter) {
  if (filter === "all") return true;
  const role = normalizeSearch(roleName);
  if (filter === "admin") return role.includes("admin") || role.includes("quan tri");
  if (filter === "manager") return role.includes("manager") || role.includes("quan ly");
  return role.includes("nhan vien") || role.includes("employee");
}

export function accountRoleBadgeClass(roleName: string) {
  const role = normalizeSearch(roleName);
  if (role.includes("admin") || role.includes("quan tri")) return "account-role-admin";
  if (role.includes("manager") || role.includes("quan ly")) return "account-role-manager";
  return "account-role-employee";
}

// Giữ state và các lời gọi API ở một nơi; các component con chỉ hiển thị và gọi lại handler.
export default function useAccountsPage(currentEmployeeId: number) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [roleValues, setRoleValues] = useState<Record<number, string>>({});
  const [roleFilter, setRoleFilter] = useState<AccountRoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [roles, setRoles] = useState<{ maVaiTro: number; tenVaiTro: string }[]>([]);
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
      const result = await apiRequest<{ created: number }>("/api/tai-khoan/import-excel", {
        method: "POST",
        body: form,
      });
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
      // Lấy đồng thời tài khoản và lựa chọn vai trò để khởi tạo các ô chọn trong bảng.
      const [list, choices] = await Promise.all([
        apiRequest<Account[]>("/api/tai-khoan"),
        apiRequest<typeof roles>("/api/tai-khoan/vai-tro"),
      ]);
      setRoles(choices);
      // Đưa mã tài khoản lớn nhất lên đầu; lọc và phân trang tiếp theo đều chạy ở frontend.
      setAccounts(list.sort((first, second) => second.maTK - first.maTK));
      setRoleValues(
        Object.fromEntries(
          list.map((account) => [
            account.maTK,
            choices.some((choice) => choice.maVaiTro === account.maVaiTro)
              ? String(account.maVaiTro)
              : "",
          ]),
        ),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải danh sách tài khoản.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const searchTerm = normalizeSearch(query);

  // Tìm theo họ tên hoặc tên đăng nhập, kết hợp đồng thời bộ lọc vai trò và trạng thái.
  const filtered = accounts.filter(
    (account) =>
      [account.hoTen, account.tenDangNhap].some(
        (value) => value && normalizeSearch(value).includes(searchTerm),
      ) &&
      matchesAccountRoleFilter(account.tenVaiTro, roleFilter) &&
      (!statusFilter || account.trangThai === statusFilter),
  );

  const pages = Math.max(1, Math.ceil(filtered.length / accountsPerPage));

  const currentPage = Math.min(page, pages);

  const firstRow = (currentPage - 1) * accountsPerPage;

  const rows = filtered.slice(firstRow, firstRow + accountsPerPage);

  const canEditRole = (account: Account) => !account.superAdmin && account.maNV !== currentEmployeeId;

  const saveRole = async (a: Account) => {
    if (!canEditRole(a)) return;
    const selectedRole = Number(roleValues[a.maTK]);
    if (!roles.some((role) => role.maVaiTro === selectedRole)) return;
    try {
      await apiRequest("/api/tai-khoan/" + a.maTK + "/vai-tro", {
        method: "PATCH",
        body: JSON.stringify({ maVaiTro: selectedRole }),
      });
      setNotice("Đã cập nhật vai trò.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không cập nhật được vai trò.");
    }
  };

  const toggle = async (a: Account) => {
    const trangThai = a.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Hoạt động";
    setError("");
    setNotice("");
    try {
      const updated = await apiRequest<Account>("/api/tai-khoan/" + a.maTK + "/trang-thai", {
        method: "PATCH",
        body: JSON.stringify({ trangThai }),
      });
      setAccounts((current) =>
        current.map((item) => (item.maTK === updated.maTK ? updated : item)),
      );
      setNotice("Đã cập nhật trạng thái tài khoản.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không cập nhật được trạng thái.");
    }
  };
 // api tạo tài khoản mới, gửi mật khẩu qua email và load lại danh sách tài khoản
  const createAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountError("");
    setSaving(true);
    try {
      await apiRequest("/api/tai-khoan", { method: "POST", body: JSON.stringify(newAccount) });
      const selectedRole = newAccount.vaiTro;
      closeAccountForm();
      setNotice(
        `Đã tạo tài khoản ${selectedRole.toLocaleLowerCase("vi")} và gửi mật khẩu qua email.`,
      );
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Không tạo được tài khoản.";
      setAccountError(
        message === "Tên đăng nhập và mật khẩu là bắt buộc."
          ? "Backend đang chạy phiên bản cũ. Vui lòng khởi động lại backend rồi thử lại."
          : message,
      );
    } finally {
      setSaving(false);
    }
  };
  return {
    loading,
    error,
    notice,
    query,
    setQuery,
    setPage,
    roleValues,
    setRoleValues,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    roles,
    accountOpen,
    newAccount,
    setNewAccount,
    accountError,
    saving,
    excelOpen,
    setExcelOpen,
    excelFile,
    setExcelFile,
    excelError,
    setExcelError,
    uploadingExcel,
    importExcel,
    openAccountForm,
    closeAccountForm,
    filtered,
    pages,
    currentPage,
    firstRow,
    rows,
    saveRole,
    canEditRole,
    toggle,
    createAccount,
  };
}
export type AccountsPageState = ReturnType<typeof useAccountsPage>;
