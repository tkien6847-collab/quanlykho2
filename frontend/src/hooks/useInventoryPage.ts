import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import { normalizeSearch } from "../utils/search";
import type { CategoryOption, StockLot, Product, Role, StorageSlot } from "../types";
import { inventoryAlertSets, type InventoryFilter } from "../utils/inventoryAlerts";
import { parseScannedFields } from "../utils/documentForm";

// Giữ state và các lời gọi API ở một nơi; các component con chỉ hiển thị và gọi lại handler.
export default function useInventoryPage({ role }: { role: Role }) {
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
  const [scannerOpen, setScannerOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [values, setValues] = useState({
    maHH: "",
    tenHH: "",
    donViTinh: "",
    donGia: "",
    viTriKe: "",
    tenDM: "",
  });
  const [showImport, setShowImport] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [preview, setPreview] = useState("");

  const imageInput = useRef<HTMLInputElement>(null);

  const imageError =
    imageFile && (imageFile.size === 0 || imageFile.size > 50 * 1024 * 1024)
      ? "Vui lòng chọn ảnh có nội dung và dung lượng tối đa 50 MB."
      : imageFile && !["image/jpeg", "image/png", "image/gif"].includes(imageFile.type)
        ? "Vui lòng chọn ảnh JPG, PNG hoặc GIF."
        : "";

  useEffect(() => {
    if (!imageFile && imageInput.current) imageInput.current.value = "";
    const url = imageFile && !imageError ? URL.createObjectURL(imageFile) : "";
    setPreview(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageFile, imageError]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleScannedCode = async (raw: string) => {
    setError("");
    try {
      const scanned = parseScannedFields(raw, true);
      let match = products.find((product) => product.maHH === scanned.code);
      if (!match) {
        const mappings = await apiRequest<{ maHH: string }[]>(
          `/api/nha-cung-cap/sku/lookup?maSku=${encodeURIComponent(scanned.code)}`,
        );
        const codes = [...new Set(mappings.map((item) => item.maHH))];
        if (codes.length > 1) {
          throw new Error("Mã SKU này liên kết với nhiều hàng hóa. Vui lòng kiểm tra lại mã.");
        }
        match = products.find((product) => product.maHH === codes[0]);
      }
      if (!match?.maHH) {
        throw new Error(`Không tìm thấy hàng hóa cho mã ${scanned.code}.`);
      }
      setProductQuery("");
      setProductSearch("");
      setSkuQuery(match.maHH);
      setSkuSearch(match.maHH);
      setCategoryFilter("");
      setActiveFilter("all");
      setCurrentPage(1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không đọc được mã QR hàng hóa.");
    }
  };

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

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setImageFile(null);
    setRemoveImage(false);
    setEditingId(null);
    setShowForm(false);
  };

  const startAdd = () => {
    if (role === "employee") return;
    setValues({ maHH: "", tenHH: "", donViTinh: "", donGia: "", viTriKe: "", tenDM: "" });
    setImageFile(null);
    setRemoveImage(false);
    setEditingId(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const startEdit = (product: Product) => {
    if (role === "employee" || product.maHH === undefined) return;
    setSelectedProduct(null);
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
    if (role === "employee") return;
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
      // Gửi thông tin hàng dạng JSON và ảnh trong cùng yêu cầu multipart.
      body.append("hangHoa", new Blob([JSON.stringify(payload)], { type: "application/json" }));
      if (imageFile) body.append("anh", imageFile);
      if (removeImage) body.append("xoaAnh", "true");
      const path =
        editingId === null ? "/api/hang-hoa" : `/api/hang-hoa/${encodeURIComponent(editingId)}`;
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

  const importExcel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!excelFile || role === "employee") return;
    if (excelFile.size === 0 || excelFile.size > 50 * 1024 * 1024) {
      setError("Vui lòng chọn file Excel có nội dung và dung lượng tối đa 50 MB.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const body = new FormData();
      body.append("file", excelFile);
      const result = await apiRequest<{ soSanPham: number }>("/api/hang-hoa/nhap-excel", {
        method: "POST",
        body,
      });
      setShowImport(false);
      setExcelFile(null);
      setNotice(`Đã thêm ${result.soSanPham} sản phẩm từ Excel.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể nhập sản phẩm từ Excel.");
    } finally {
      setSaving(false);
    }
  };

  const toggleProductStatus = async (product: Product) => {
    if (role === "employee" || product.maHH === undefined) return;
    const nextStatus = product.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Hoạt động";
    if (
      !window.confirm(
        `${nextStatus === "Ngừng hoạt động" ? "Ngừng hoạt động" : "Kích hoạt lại"} hàng hóa "${product.tenHH}"?`,
      )
    )
      return;
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const updated = await apiRequest<Product>(
        `/api/hang-hoa/${encodeURIComponent(product.maHH)}/trang-thai`,
        {
          method: "PATCH",
          body: JSON.stringify({ trangThai: nextStatus }),
        },
      );
      const updatedProduct = { ...product, ...updated, tenDM: updated.tenDM || product.tenDM };
      setProducts((current) =>
        current.map((item) => (item.maHH === updatedProduct.maHH ? updatedProduct : item)),
      );
      setSelectedProduct((current) =>
        current?.maHH === updatedProduct.maHH ? updatedProduct : current,
      );
      setNotice(
        nextStatus === "Ngừng hoạt động"
          ? "Đã chuyển hàng hóa sang ngừng hoạt động."
          : "Đã kích hoạt lại hàng hóa.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái hàng hóa.");
    } finally {
      setSaving(false);
    }
  };

  const existing = products.find((product) => product.maHH === editingId);

  const shownImage = preview || (!removeImage && existing?.hinhAnh);

  const productStorageLocations = (product: Product) => {
    const locationCodes = new Set<string>();
    const addLocation = (code?: string | null) => {
      if (!code) return;
      const normalizedCode = code.toLocaleUpperCase("vi");
      const slot = locations.find(
        (item) => item.maViTriCode.toLocaleUpperCase("vi") === normalizedCode,
      );
      locationCodes.add(slot?.maViTriCode ?? normalizedCode);
    };
    const activeLots = product.maHH
      ? lots.filter((lot) => lot.maHH === product.maHH && lot.conLai > 0)
      : [];
    activeLots.forEach((lot) => {
      if (lot.viTri) addLocation(lot.viTri);
      else locationCodes.add("Chưa có");
    });
    const trackedQuantity = activeLots.reduce((total, lot) => total + lot.conLai, 0);
    if (product.soLuongTon > trackedQuantity) addLocation(product.viTriKe);
    return [...locationCodes]
      .sort((first, second) => first.localeCompare(second, "vi", { numeric: true }));
  };

  const { expiring } = inventoryAlertSets(lots);

  const matchesFilter = (product: Product, filter: InventoryFilter) => {
    if (filter === "all") return true;
    if (filter === "enabled") return product.trangThai === "Hoạt động";
    if (filter === "disabled") return product.trangThai === "Ngừng hoạt động";
    if (filter === "in") return product.soLuongTon > 0;
    if (filter === "low") return product.soLuongTon > 0 && product.soLuongTon <= 5;
    if (filter === "expiry") return product.maHH !== undefined && expiring.has(product.maHH);
    return product.soLuongTon === 0;
  };

  const searchTerm = normalizeSearch(productSearch);

  const skuTerm = normalizeSearch(skuSearch);

  const searchedProducts = products.filter(
    (product) =>
      normalizeSearch(product.tenHH).includes(searchTerm) &&
      normalizeSearch(product.maHH ?? "").includes(skuTerm) &&
      (!categoryFilter || String(product.maDM ?? "") === categoryFilter),
  );

  const filters: { id: InventoryFilter; label: string; icon: string; count: number }[] = [
    { id: "all", label: "Tất cả", icon: "", count: searchedProducts.length },
    {
      id: "enabled",
      label: "Hoạt động",
      icon: "",
      count: searchedProducts.filter((product) => matchesFilter(product, "enabled")).length,
    },
    {
      id: "disabled",
      label: "Ngừng hoạt động",
      icon: "",
      count: searchedProducts.filter((product) => matchesFilter(product, "disabled")).length,
    },
    {
      id: "in",
      label: "Còn hàng",
      icon: "",
      count: searchedProducts.filter((product) => matchesFilter(product, "in")).length,
    },
    {
      id: "low",
      label: "Sắp hết hàng",
      icon: "⚠",
      count: searchedProducts.filter((product) => matchesFilter(product, "low")).length,
    },
    {
      id: "expiry",
      label: "Sắp hết hạn",
      icon: "⌛",
      count: searchedProducts.filter((product) => matchesFilter(product, "expiry")).length,
    },
    {
      id: "out",
      label: "Hết hàng",
      icon: "●",
      count: searchedProducts.filter((product) => matchesFilter(product, "out")).length,
    },
  ];

  const filteredProducts = searchedProducts.filter((product) =>
    matchesFilter(product, activeFilter),
  );

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / 10));

  const safePage = Math.min(currentPage, pageCount);

  const visibleProducts = filteredProducts.slice((safePage - 1) * 10, safePage * 10);

  const originalCategoryName =
    editingId === null ? undefined : products.find((product) => product.maHH === editingId)?.tenDM;
  return {
    role,
    products,
    categories,
    activeFilter,
    setActiveFilter,
    setCurrentPage,
    productQuery,
    setProductQuery,
    setProductSearch,
    skuQuery,
    setSkuQuery,
    setSkuSearch,
    scannerOpen,
    setScannerOpen,
    handleScannedCode,
    categoryFilter,
    setCategoryFilter,
    selectedProduct,
    setSelectedProduct,
    values,
    setValues,
    showImport,
    setShowImport,
    excelFile,
    setExcelFile,
    importExcel,
    imageFile,
    setImageFile,
    removeImage,
    setRemoveImage,
    imageInput,
    imageError,
    editingId,
    showForm,
    loading,
    saving,
    error,
    notice,
    resetForm,
    startAdd,
    startEdit,
    submit,
    toggleProductStatus,
    existing,
    shownImage,
    productStorageLocations,
    expiring,
    searchedProducts,
    filters,
    filteredProducts,
    pageCount,
    safePage,
    visibleProducts,
    originalCategoryName,
  };
}
export type InventoryPageState = ReturnType<typeof useInventoryPage>;
