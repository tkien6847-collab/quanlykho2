import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { ActivityStatus, Category, Product } from "../types";
import { normalizeSearch } from "../utils/search";

const endpoint = "/api/danh-muc";
const perPage = 5;

export default function CategoryPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [listError, setListError] = useState("");
  const [statusError, setStatusError] = useState("");
  const [updatingCategory, setUpdatingCategory] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [detailCategory, setDetailCategory] = useState<Category | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void apiRequest<Category[]>(endpoint, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setCategories(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setListError(cause instanceof Error ? cause.message : "Không tải được danh sách danh mục.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);


  useEffect(() => {
    if (!detailCategory) return;
    const controller = new AbortController();
    setProductsLoading(true);
    setProductsError("");
    void apiRequest<Product[]>("/api/hang-hoa", { signal: controller.signal })
      .then((products) => {
        if (!controller.signal.aborted) setCategoryProducts(products.filter((product) => product.maDM === detailCategory.maDM));
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setProductsError(cause instanceof Error ? cause.message : "Không tải được mặt hàng.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setProductsLoading(false);
      });
    return () => controller.abort();
  }, [detailCategory]);

  const activeCount = categories.filter((category) => category.trangThai !== "Ngừng hoạt động").length;
  const matching = categories.filter((category) =>
    normalizeSearch(category.tenDM).includes(normalizeSearch(query)) &&
    (!statusFilter || category.trangThai === statusFilter),
  );
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * perPage;
  const visibleCategories = matching.slice(start, start + perPage);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setName(category.tenDM);
    setDescription(category.moTa ?? "");
    setFormError("");
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    setEditing(null);
    setFormError("");
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || saving) return;
    setFormError("");
    setNotice("");
    setSaving(true);
    try {
      const saved = await apiRequest<Category>(editing ? `${endpoint}/${editing.maDM}` : endpoint, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({ tenDM: name, moTa: description }),
      });
      setCategories((current) => editing
        ? current.map((category) => category.maDM === saved.maDM ? saved : category)
        : [saved, ...current]);
      setPage(1);
      setNotice(editing ? "Đã cập nhật danh mục." : "Đã thêm danh mục.");
      setDialogOpen(false);
      setEditing(null);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Không lưu được danh mục.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (category: Category) => {
    if (updatingCategory !== null) return;
    const trangThai: ActivityStatus = category.trangThai === "Ngừng hoạt động"
      ? "Hoạt động" : "Ngừng hoạt động";
    setUpdatingCategory(category.maDM);
    setStatusError("");
    setNotice("");
    try {
      const updated = await apiRequest<Pick<Category, "maDM" | "trangThai">>(
        `${endpoint}/${category.maDM}/trang-thai`,
        { method: "PATCH", body: JSON.stringify({ trangThai }) },
      );
      setCategories((current) => current.map((row) =>
        row.maDM === updated.maDM ? { ...row, trangThai: updated.trangThai } : row,
      ));
      setNotice(`Đã ${trangThai.toLocaleLowerCase("vi")} danh mục.`);
    } catch (cause) {
      setStatusError(cause instanceof Error ? cause.message : "Không cập nhật được trạng thái danh mục.");
    } finally {
      setUpdatingCategory(null);
    }
  };

  return (
    <section className="workspace-page category-workspace">
      <header className="category-page-header">
        <div>
          <h1>Quản lý danh mục</h1>
          <p>Quản lý và phân loại hàng hóa trong kho</p>
        </div>
        <button type="button" className="button category-add-button" onClick={openCreate} disabled={loading || Boolean(listError)}>
          + Thêm danh mục
        </button>
      </header>

      <div className="category-summary">
        <article className="category-summary-card"><span className="category-summary-icon category-summary-total">▱</span><span>Tổng danh mục</span><strong>{categories.length}</strong></article>
        <article className="category-summary-card"><span className="category-summary-icon category-summary-active">✓</span><span>Đang hoạt động</span><strong>{activeCount}</strong></article>
        <article className="category-summary-card"><span className="category-summary-icon category-summary-inactive">•</span><span>Ngừng hoạt động</span><strong>{categories.length - activeCount}</strong></article>
      </div>

      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <section className="panel category-list-card" aria-labelledby="category-list-title">
        <div className="category-list-header"><h2 id="category-list-title">Danh sách danh mục</h2></div>
        <div className="category-list-filters">
          <input
            type="search"
            aria-label="Tìm theo tên danh mục"
            placeholder="Tìm kiếm tên danh mục..."
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
          />
          <select
            aria-label="Lọc danh mục theo trạng thái"
            value={statusFilter}
            onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Hoạt động">Hoạt động</option>
            <option value="Ngừng hoạt động">Ngừng hoạt động</option>
          </select>
        </div>
        {listError && <div className="alert alert-error category-list-error" role="alert">{listError}</div>}
        {statusError && <div className="alert alert-error category-list-error" role="alert">{statusError}</div>}
        {loading ? <div className="loading-state" role="status">Đang tải danh mục…</div> : !listError && (
          <>
            <div className="table-wrap">
              <table className="category-table">
                <thead><tr><th scope="col">STT</th><th scope="col">Tên danh mục</th><th scope="col">Mô tả</th><th scope="col">Mặt hàng</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
                <tbody>
                  {visibleCategories.map((category, index) => {
                    const active = category.trangThai !== "Ngừng hoạt động";
                    const action = active ? "Ngừng hoạt động" : "Kích hoạt";
                    return (
                      <tr key={category.maDM} className="category-clickable-row" tabIndex={0}
                        onClick={() => setDetailCategory(category)}
                        onKeyDown={(event) => {
                          if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                            event.preventDefault();
                            setDetailCategory(category);
                          }
                        }}>
                        <td>{start + index + 1}</td>
                        <th scope="row"><button type="button" className="category-detail-trigger" onClick={() => setDetailCategory(category)} aria-label={`Xem mặt hàng thuộc danh mục ${category.tenDM}`}>{category.tenDM}</button></th>
                        <td className="category-description-cell">{category.moTa || ""}</td>
                        <td><button type="button" className="category-count-trigger" onClick={() => setDetailCategory(category)} aria-label={`Xem ${category.soMatHang ?? 0} mặt hàng thuộc danh mục ${category.tenDM}`}>{category.soMatHang?.toLocaleString("vi-VN") ?? "0"}</button></td>
                        <td><span className={active ? "status-active" : "status-inactive"}>● {category.trangThai}</span></td>
                        <td>
                          <div className="category-actions">
                            <button type="button" className="category-edit-button" title={`Sửa ${category.tenDM}`} aria-label={`Sửa danh mục ${category.tenDM}`} onClick={(event) => { event.stopPropagation(); openEdit(category); }}>
                              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1 10-10a2 2 0 0 0-3-3l-10 10L4 20Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="m14.5 7.5 3 3" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
                            </button>
                            <button type="button" className="button button-secondary category-status-button" disabled={updatingCategory !== null} onClick={(event) => { event.stopPropagation(); void changeStatus(category); }}>{action}</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleCategories.length === 0 && <tr><td colSpan={6} className="category-empty">Không tìm thấy danh mục phù hợp.</td></tr>}
                </tbody>
              </table>
            </div>
            {matching.length > 0 && <div className="category-list-footer">
              <span>Trang {currentPage}/{pageCount} · {matching.length} danh mục</span>
              <nav aria-label="Phân trang danh mục">
                <button type="button" className="button button-secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trước</button>
                <button type="button" className="button button-secondary" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Sau</button>
              </nav>
            </div>}
          </>
        )}
      </section>

      {detailCategory && <div className="modal-backdrop category-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailCategory(null); }}>
        <section className="panel category-modal category-detail-modal" role="dialog" aria-modal="true" aria-labelledby="category-detail-title">
          <div className="category-modal-header"><div><h2 id="category-detail-title">{detailCategory.tenDM}</h2><p>Các mặt hàng thuộc danh mục</p></div><button type="button" aria-label="Đóng" onClick={() => setDetailCategory(null)}>×</button></div>
          {detailCategory.moTa && <p className="category-detail-description">{detailCategory.moTa}</p>}
          {productsLoading ? <p role="status">Đang tải mặt hàng…</p> : productsError ? <div className="alert alert-error" role="alert">{productsError}</div> : categoryProducts.length ? (
            <div className="table-wrap"><table className="category-products-table"><thead><tr><th>Mã hàng</th><th>Tên hàng hóa</th><th>Đơn vị</th><th>Tồn kho</th><th>Trạng thái</th></tr></thead><tbody>
              {categoryProducts.map((product) => <tr key={product.maHH}><td>{product.maHH}</td><td>{product.tenHH}</td><td>{product.donViTinh}</td><td>{product.soLuongTon}</td><td>{product.trangThai}</td></tr>)}
            </tbody></table></div>
          ) : <p className="category-detail-empty">Danh mục này chưa có mặt hàng.</p>}
        </section>
      </div>}

      {dialogOpen && <div className="modal-backdrop category-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
        <section className="panel category-modal" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
          <div className="category-modal-header"><h2 id="category-dialog-title">{editing ? "Sửa danh mục" : "Thêm danh mục"}</h2><button type="button" aria-label="Đóng" onClick={closeDialog}>×</button></div>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          <form className="form-stack" onSubmit={(event) => void saveCategory(event)}>
            <label className="field"><span>Tên danh mục <b>*</b></span><input required maxLength={100} value={name} disabled={saving} onChange={(event) => setName(event.target.value)} /></label>
            {editing && <label className="field"><span>Mô tả</span><textarea rows={4} maxLength={200} value={description} disabled={saving} onChange={(event) => setDescription(event.target.value)} /></label>}
            <div className="category-modal-actions"><button type="button" className="button button-secondary" onClick={closeDialog} disabled={saving}>Hủy</button><button type="submit" className="button category-save" disabled={saving}>{saving ? "Đang lưu…" : "Lưu danh mục"}</button></div>
          </form>
        </section>
      </div>}
    </section>
  );
}
