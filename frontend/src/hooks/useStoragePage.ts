import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import type { CategoryOption, StockLot, Product, StorageSlot, StorageRack } from "../types";

export function slotProductsCount(products: Product[], code: string) {
  return products.filter(
    (product) => product.viTriKe?.toLocaleUpperCase("vi") === code.toLocaleUpperCase("vi"),
  ).length;
}

// Giữ state và các lời gọi API ở một nơi; các component con chỉ hiển thị và gọi lại handler.
export default function useStoragePage({ canManage }: { canManage: boolean }) {
  const [slots, setSlots] = useState<StorageSlot[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [rackConfigs, setRackConfigs] = useState<StorageRack[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedRack, setSelectedRack] = useState("");
  const [selectedSlotCode, setSelectedSlotCode] = useState<string | null>(null);
  const [destination, setDestination] = useState("");
  const [moveQuantity, setMoveQuantity] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [occupancyFilter, setOccupancyFilter] = useState<
    "all" | "empty" | "normal" | "near" | "full"
  >("all");
  const [rackFormOpen, setRackFormOpen] = useState(false);
  const [newRack, setNewRack] = useState({
    maKe: "",
    soTang: "4",
    soOViTang: "5",
    sucChuaMoiO: "50",
    danhMucChoPhep: [] as number[],
  });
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
      const placed = productData.flatMap((product) => {
        const balances = new Map<string, number>();
        const productLots = lots.filter(
          (lot) => lot.maHH === product.maHH && lot.viTri && lot.conLai > 0,
        );
        for (const lot of productLots) {
          if (!lot.viTri) continue;
          const lotLocation = lot.viTri;
          const location =
            slotData.find(
              (slot) =>
                slot.maViTriCode.toLocaleUpperCase("vi") === lotLocation.toLocaleUpperCase("vi"),
            )?.maViTriCode ?? lotLocation;
          balances.set(location, (balances.get(location) ?? 0) + lot.conLai);
        }
        const trackedQuantity = lots
          .filter((lot) => lot.maHH === product.maHH && lot.conLai > 0)
          .reduce((total, lot) => total + lot.conLai, 0);
        if (product.viTriKe && product.soLuongTon > trackedQuantity) {
          const location =
            slotData.find(
              (slot) =>
                slot.maViTriCode.toLocaleUpperCase("vi") ===
                product.viTriKe?.toLocaleUpperCase("vi"),
            )?.maViTriCode ?? product.viTriKe;
          balances.set(
            location,
            (balances.get(location) ?? 0) + product.soLuongTon - trackedQuantity,
          );
        }
        return Array.from(balances, ([viTriKe, soLuongTon]) => ({
          ...product,
          viTriKe,
          soLuongTon,
        }));
      });
      setProducts(placed);
      if (!rackData.some((rack) => rack.maKe === selectedRack))
        setSelectedRack(rackData[0]?.maKe ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải sơ đồ kho.");
    } finally {
      setLoading(false);
    }
  }, [selectedRack]);

  useEffect(() => {
    void load();
  }, [load]);

  const racks = rackConfigs
    .map((rack) => rack.maKe)
    .sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));

  const rackSlots = slots.filter((slot) => slot.maKe === selectedRack);

  const selectedRackInfo = rackConfigs.find((rack) => rack.maKe === selectedRack);

  const selectedSlot = slots.find((slot) => slot.maViTriCode === selectedSlotCode) ?? null;

  const slotProducts = selectedSlot
    ? products.filter(
        (product) =>
          product.viTriKe?.toLocaleUpperCase("vi") ===
          selectedSlot.maViTriCode.toLocaleUpperCase("vi"),
      )
    : [];

  useEffect(() => {
    if (!selectedSlotCode) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedSlotCode(null);
        setDestination("");
        setMoveQuantity("");
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedSlotCode]);

  // Gửi yêu cầu chuyển vị trí lên backend để kiểm tra điều kiện trước khi cập nhật giao diện.
  const moveProduct = async (product: Product) => {
    if (!product.maHH || !destination) return;
    const quantity = Number(moveQuantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.soLuongTon) {
      setError(`Số lượng chuyển phải từ 1 đến ${product.soLuongTon}.`);
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/vi-tri-kho/hang-hoa/${encodeURIComponent(product.maHH)}`, {
        method: "PATCH",
        body: JSON.stringify({ maViTriCode: destination, tuViTri: selectedSlotCode, soLuong: quantity }),
      });
      setNotice(`Đã chuyển ${quantity} ${product.donViTinh} ${product.tenHH} đến ${destination}.`);
      setDestination("");
      setMoveQuantity("");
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
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await apiRequest<StorageSlot[]>(
        editingRack
          ? `/api/vi-tri-kho/day-ke/${encodeURIComponent(editingRack)}`
          : "/api/vi-tri-kho/day-ke",
        {
          method: editingRack ? "PUT" : "POST",
          body: JSON.stringify({
            maKe,
            soTang: Number(newRack.soTang),
            soOViTang: Number(newRack.soOViTang),
            sucChuaMoiO: Number(newRack.sucChuaMoiO),
            danhMucChoPhep: newRack.danhMucChoPhep,
          }),
        },
      );
      setNewRack({ maKe: "", soTang: "4", soOViTang: "5", sucChuaMoiO: "50", danhMucChoPhep: [] });
      setRackFormOpen(false);
      setEditingRack(null);
      await load();
      setSelectedRack(saved[0]?.maKe ?? maKe.toUpperCase());
      setSelectedSlotCode(null);
      setRackPage(1);
      setNotice(
        editingRack
          ? `Đã cập nhật kệ ${maKe.toUpperCase()}.`
          : `Đã tạo kệ ${maKe.toUpperCase()} với ${newRack.soTang} tầng, mỗi tầng ${newRack.soOViTang} ô.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu thông tin kệ.");
    } finally {
      setSaving(false);
    }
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
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiRequest<void>(`/api/vi-tri-kho/day-ke/${encodeURIComponent(rack)}`, {
        method: "DELETE",
      });
      if (selectedRack === rack) {
        setSelectedSlotCode(null);
        setSelectedRack("");
      }
      setNotice(`Đã xóa dãy kệ ${rack}.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa dãy kệ.");
    } finally {
      setSaving(false);
    }
  };

  const occupancy = (slot: StorageSlot) =>
    products
      .filter(
        (product) =>
          product.viTriKe?.toLocaleUpperCase("vi") === slot.maViTriCode.toLocaleUpperCase("vi"),
      )
      .reduce((sum, product) => sum + (product.soLuongTon ?? 0), 0);

  const rackStats = (rack: string) => {
    const rackRows = slots.filter((slot) => slot.maKe === rack);
    const capacity = rackRows.reduce((sum, slot) => sum + slot.sucChua, 0);
    const quantity = rackRows.reduce((sum, slot) => sum + occupancy(slot), 0);
    const ratio = capacity ? (quantity / capacity) * 100 : 0;
    const percent = Math.min(100, Math.round(ratio));
    const config = rackConfigs.find((item) => item.maKe === rack);
    const status = ratio === 0 ? "empty" : ratio >= 100 ? "full" : ratio > 80 ? "near" : "normal";
    return { rackRows, capacity, quantity, percent, config, status };
  };

  const visibleRacks = racks.filter((rack) => {
    const stats = rackStats(rack);
    const categoryMatches =
      !categoryFilter ||
      !stats.config?.danhMucChoPhep.length ||
      stats.config.danhMucChoPhep.includes(Number(categoryFilter));
    return categoryMatches && (occupancyFilter === "all" || stats.status === occupancyFilter);
  });

  const rackPageCount = Math.max(1, Math.ceil(visibleRacks.length / 4));

  const safeRackPage = Math.min(rackPage, rackPageCount);

  const pagedRacks = visibleRacks.slice((safeRackPage - 1) * 4, safeRackPage * 4);
  return {
    canManage,
    slots,
    products,
    categories,
    selectedRack,
    setSelectedRack,
    selectedSlotCode,
    setSelectedSlotCode,
    destination,
    setDestination,
    moveQuantity,
    setMoveQuantity,
    loading,
    saving,
    error,
    notice,
    categoryFilter,
    setCategoryFilter,
    occupancyFilter,
    setOccupancyFilter,
    rackFormOpen,
    setRackFormOpen,
    newRack,
    setNewRack,
    setRackPage,
    editingRack,
    setEditingRack,
    load,
    racks,
    rackSlots,
    selectedRackInfo,
    selectedSlot,
    slotProducts,
    moveProduct,
    saveRack,
    editRack,
    startCreateRack,
    deleteRack,
    occupancy,
    rackStats,
    visibleRacks,
    rackPageCount,
    safeRackPage,
    pagedRacks,
  };
}
export type StoragePageState = ReturnType<typeof useStoragePage>;
