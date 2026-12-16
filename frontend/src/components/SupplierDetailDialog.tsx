import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { Product, Supplier } from "../types";
import { normalizeSearch } from "../utils/search";

type SupplierSku = { maHH: string; maSku: string };

export default function SupplierDetailDialog({ supplier, onClose, onSaved }: { supplier: Supplier; onClose: () => void; onSaved: (supplier: Supplier) => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [linked, setLinked] = useState<string[]>([]);
  const [supplierSkus, setSupplierSkus] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [skuNotice, setSkuNotice] = useState("");
  const [editingContact, setEditingContact] = useState(false);
  const [contact, setContact] = useState({ soDienThoai: supplier.soDienThoai, email: supplier.email, diaChi: supplier.diaChi });
  const [savingContact, setSavingContact] = useState(false);
  const [editingSku, setEditingSku] = useState<{ maHH: string; tenHH: string; value: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      apiRequest<Product[]>("/api/hang-hoa", { signal: controller.signal }),
      apiRequest<string[]>(`/api/nha-cung-cap/${supplier.maNCC}/hang-hoa`, { signal: controller.signal }),
      apiRequest<SupplierSku[]>(`/api/nha-cung-cap/${supplier.maNCC}/sku`, { signal: controller.signal }),
    ]).then(([items, codes, skus]) => {
      if (!controller.signal.aborted) {
        setProducts(items);
        setLinked(codes);
        setSupplierSkus(Object.fromEntries(skus.map((item) => [item.maHH, item.maSku])));
      }
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không tải được chi tiết nhà cung cấp.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [supplier.maNCC]);

  const openPicker = () => {
    setDraft(linked);
    setQuery("");
    setError("");
    setPickerOpen(true);
  };

  const saveContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingContact(true);
    setError("");
    try {
      const updated = await apiRequest<Supplier>(`/api/nha-cung-cap/${supplier.maNCC}/lien-he`, {
        method: "PUT",
        body: JSON.stringify(contact),
      });
      onSaved({ ...updated, soMatHangCungCap: linked.length });
      setEditingContact(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không cập nhật được thông tin liên hệ.");
    } finally {
      setSavingContact(false);
    }
  };

  const toggle = (code: string) => {
    setDraft((current) => current.includes(code)
      ? current.filter((item) => item !== code) : [...current, code]);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await apiRequest<string[]>(`/api/nha-cung-cap/${supplier.maNCC}/hang-hoa`, {
        method: "PUT",
        body: JSON.stringify({ maHangHoa: draft }),
      });
      setLinked(result);
      onSaved({ ...supplier, soMatHangCungCap: result.length });
      setPickerOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không lưu được danh sách mặt hàng.");
    } finally {
      setSaving(false);
    }
  };

  const linkedProducts = products.filter((product) => product.maHH && linked.includes(product.maHH));

  const saveSku = async (code: string) => {
    if (!editingSku) return;
    setSaving(true);
    setError("");
    setSkuNotice("");
    try {
      await apiRequest(`/api/nha-cung-cap/${supplier.maNCC}/sku`, {
        method: "PUT",
        body: JSON.stringify({ maHH: code, maSku: editingSku.value }),
      });
      setSupplierSkus((current) => {
        if (editingSku.value.trim()) return { ...current, [code]: editingSku.value.trim() };
        const next = { ...current };
        delete next[code];
        return next;
      });
      setSkuNotice(`Đã lưu SKU nhà cung cấp cho mặt hàng ${code}.`);
      setEditingSku(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không lưu được SKU nhà cung cấp.");
    } finally {
      setSaving(false);
    }
  };
  const availableProducts = products.filter((product) =>
    normalizeSearch(`${product.maHH ?? ""} ${product.tenHH}`).includes(normalizeSearch(query)));

  return <>
    <div className="modal-backdrop supplier-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="details-modal supplier-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="supplier-detail-title">
        <div className="panel-heading">
          <div><h2 id="supplier-detail-title">{supplier.tenNCC}</h2><p>{supplier.maNccCode ?? `NCC #${supplier.maNCC}`}</p></div>
          <button type="button" className="text-button" onClick={onClose}>Đóng</button>
        </div>
        <div className="supplier-contact-heading"><h3>Thông tin liên hệ</h3>{!editingContact && <button type="button" className="button button-secondary" onClick={() => { setContact({ soDienThoai: supplier.soDienThoai, email: supplier.email, diaChi: supplier.diaChi }); setError(""); setEditingContact(true); }}>Sửa liên hệ</button>}</div>
        {editingContact ? <form className="form-stack supplier-contact-form" onSubmit={(event) => void saveContact(event)}>
          <label className="field"><span>Số điện thoại</span><input type="tel" required maxLength={20} value={contact.soDienThoai} disabled={savingContact} onChange={(event) => setContact((current) => ({ ...current, soDienThoai: event.target.value }))} /></label>
          <label className="field"><span>Email</span><input type="email" required maxLength={100} value={contact.email} disabled={savingContact} onChange={(event) => setContact((current) => ({ ...current, email: event.target.value }))} /></label>
          <label className="field"><span>Địa chỉ</span><input type="text" required maxLength={200} value={contact.diaChi} disabled={savingContact} onChange={(event) => setContact((current) => ({ ...current, diaChi: event.target.value }))} /></label>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <div className="supplier-picker-actions"><button type="button" className="button button-secondary" disabled={savingContact} onClick={() => { setEditingContact(false); setError(""); }}>Hủy</button><button type="submit" className="button button-primary" disabled={savingContact}>{savingContact ? "Đang lưu…" : "Lưu liên hệ"}</button></div>
        </form> : <dl className="supplier-detail-fields">
          <div><dt>Số điện thoại</dt><dd>{supplier.soDienThoai}</dd></div>
          <div><dt>Email</dt><dd>{supplier.email}</dd></div>
          <div><dt>Địa chỉ</dt><dd>{supplier.diaChi}</dd></div>
          <div><dt>Trạng thái</dt><dd>{supplier.trangThai}</dd></div>
        </dl>}
        <div className="supplier-products-heading"><h3>Mặt hàng cung cấp</h3><button type="button" className="button button-primary" disabled={loading} onClick={openPicker}>+ Thêm mặt hàng</button></div>
        {loading ? <div className="loading-state">Đang tải mặt hàng…</div> : linkedProducts.length ? (
          <ul className="supplier-product-list">{linkedProducts.map((product) => <li key={product.maHH}>
            <div className="supplier-product-name">
              <strong>{product.tenHH}</strong>
              <span>Mã kho: {product.maHH}</span>
            </div>
            <div className="supplier-sku-display">
              <div>
                <span>SKU nhà cung cấp</span>
                <strong>{supplierSkus[product.maHH!] || "Chưa có SKU"}</strong>
              </div>
              <button
                type="button"
                className="category-edit-button supplier-sku-edit"
                title={`Sửa SKU nhà cung cấp cho ${product.tenHH}`}
                aria-label={`Sửa SKU nhà cung cấp cho ${product.tenHH}`}
                disabled={saving}
                onClick={() => {
                  setError("");
                  setSkuNotice("");
                  setEditingSku({
                    maHH: product.maHH!,
                    tenHH: product.tenHH,
                    value: supplierSkus[product.maHH!] ?? "",
                  });
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1 10-10a2 2 0 0 0-3-3l-10 10L4 20Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="m14.5 7.5 3 3" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
              </button>
            </div>
          </li>)}</ul>
        ) : <p className="supplier-products-empty">Chưa gắn mặt hàng nào.</p>}
        {error && !pickerOpen && !editingContact && <div className="alert alert-error" role="alert">{error}</div>}
        {skuNotice && <div className="alert alert-success" role="status">{skuNotice}</div>}
      </section>
    </div>
    {pickerOpen && <div className="modal-backdrop supplier-picker-backdrop">
      <section className="details-modal supplier-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="supplier-picker-title">
        <div className="panel-heading"><h2 id="supplier-picker-title">Chọn mặt hàng cho {supplier.tenNCC}</h2><button type="button" className="text-button" disabled={saving} onClick={() => setPickerOpen(false)}>Đóng</button></div>
        <input className="supplier-product-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên hoặc mã hàng..." aria-label="Tìm mặt hàng" />
        <div className="supplier-picker-list">
          {availableProducts.map((product) => product.maHH && <label key={product.maHH} className="supplier-picker-option"><input type="checkbox" checked={draft.includes(product.maHH)} onChange={() => toggle(product.maHH!)} /><span>{product.tenHH}<small>{product.maHH}</small></span></label>)}
          {!availableProducts.length && <p className="supplier-products-empty">Không tìm thấy mặt hàng.</p>}
        </div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="supplier-picker-actions"><button type="button" className="button button-secondary" disabled={saving} onClick={() => setPickerOpen(false)}>Hủy</button><button type="button" className="button button-primary" disabled={saving} onClick={() => void save()}>{saving ? "Đang lưu…" : `Lưu (${draft.length})`}</button></div>
      </section>
    </div>}
    {editingSku && <div className="modal-backdrop supplier-sku-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) setEditingSku(null);
    }}>
      <section
        className="details-modal supplier-sku-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="supplier-sku-title"
        onKeyDown={(event) => {
          if (event.key === "Escape" && !saving) setEditingSku(null);
        }}
      >
        <div className="panel-heading">
          <div>
            <h2 id="supplier-sku-title">Sửa SKU nhà cung cấp</h2>
            <p>{editingSku.tenHH} · Mã kho: {editingSku.maHH}</p>
          </div>
          <button type="button" className="text-button" disabled={saving} onClick={() => setEditingSku(null)}>Đóng</button>
        </div>
        <form className="supplier-sku-form" onSubmit={(event) => {
          event.preventDefault();
          void saveSku(editingSku.maHH);
        }}>
          <label className="field">
            <span>SKU nhà cung cấp</span>
            <input
              autoFocus
              type="text"
              required
              maxLength={128}
              value={editingSku.value}
              disabled={saving}
              onChange={(event) => setEditingSku((current) => current ? { ...current, value: event.target.value } : null)}
            />
          </label>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <div className="supplier-picker-actions">
            <button type="button" className="button button-secondary" disabled={saving} onClick={() => setEditingSku(null)}>Hủy</button>
            <button type="submit" className="button button-primary" disabled={saving || !editingSku.value.trim()}>{saving ? "Đang lưu…" : "Lưu SKU"}</button>
          </div>
        </form>
      </section>
    </div>}
  </>;
}
