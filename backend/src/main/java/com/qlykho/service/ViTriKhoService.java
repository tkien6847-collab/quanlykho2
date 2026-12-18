package com.qlykho.service;

import com.qlykho.dto.KeLuuTruResponse;
import com.qlykho.dto.TaoKeLuuTruRequest;
import com.qlykho.entity.DanhMuc;
import com.qlykho.entity.HangHoa;
import com.qlykho.entity.KeLuuTru;
import com.qlykho.entity.ViTriKho;
import com.qlykho.entity.TonLo;
import com.qlykho.repository.DanhMucRepository;
import com.qlykho.repository.KeLuuTruRepository;
import com.qlykho.repository.TonLoRepository;
import org.springframework.transaction.annotation.Isolation;
import com.qlykho.repository.HangHoaRepository;
import com.qlykho.repository.ViTriKhoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class ViTriKhoService {
    private final ViTriKhoRepository viTriKhoRepository;
    private final HangHoaRepository hangHoaRepository;
    private final KeLuuTruRepository racks;
    private final DanhMucRepository categories;
    private final TonLoRepository stock;

    public List<TonLo> tonLo() { return stock.findByConLaiGreaterThan(0); }

    public ViTriKhoService(ViTriKhoRepository viTriKhoRepository, HangHoaRepository hangHoaRepository,
            TonLoRepository stock, KeLuuTruRepository racks, DanhMucRepository categories) {
        this.stock = stock;
        this.viTriKhoRepository = viTriKhoRepository;
        this.hangHoaRepository = hangHoaRepository;
        this.racks = racks;
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public List<ViTriKho> layDanhSachViTri() {
        Map<String, List<Integer>> allowedCategories = racks.findAll().stream()
                .collect(Collectors.toMap(KeLuuTru::getMaKe,
                        rack -> rack.getDanhMucChoPhep().stream().sorted().toList()));
        return viTriKhoRepository.findAllByOrderByMaKeAscTangAscViTriOAsc().stream()
                .peek(slot -> slot.setDanhMucChoPhep(allowedCategories.getOrDefault(slot.getMaKe(), List.of())))
                .toList();
    }

    @Transactional
    public List<KeLuuTruResponse> layDanhSachDayKe() {
        Map<String, List<ViTriKho>> slotsByRack = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        viTriKhoRepository.findAllByOrderByMaKeAscTangAscViTriOAsc()
                .forEach(slot -> slotsByRack.computeIfAbsent(slot.getMaKe(), ignored -> new ArrayList<>()).add(slot));
        Map<String, KeLuuTru> configured = racks.findAll().stream()
                .collect(Collectors.toMap(KeLuuTru::getMaKe, rack -> rack, (first, second) -> first,
                        () -> new TreeMap<>(String.CASE_INSENSITIVE_ORDER)));
        return slotsByRack.entrySet().stream().map(entry -> {
            List<ViTriKho> slots = entry.getValue();
            KeLuuTru rack = configured.get(entry.getKey());
            int levels = slots.stream().mapToInt(ViTriKho::getTang).max().orElse(1);
            int bins = slots.stream().mapToInt(ViTriKho::getViTriO).max().orElse(1);
            int capacity = slots.get(0).getSucChua();
            return new KeLuuTruResponse(entry.getKey(),
                    rack == null ? levels : rack.getSoTang(),
                    rack == null ? bins : rack.getSoOViTang(),
                    rack == null ? capacity : rack.getSucChuaMoiO(),
                    rack == null ? List.of() : rack.getDanhMucChoPhep().stream().sorted().toList());
        }).toList();
    }

    @Transactional
    public List<ViTriKho> taoDayKe(TaoKeLuuTruRequest request) {
        if (request == null) throw new IllegalArgumentException("Thông tin kệ không hợp lệ.");
        String maKe = request.maKe();
        if (maKe == null || !maKe.trim().matches("[A-Za-z0-9]{1,20}")) {
            throw new IllegalArgumentException("Mã kệ chỉ gồm chữ và số, tối đa 20 ký tự.");
        }
        String rack = maKe.trim().toUpperCase(Locale.ROOT);
        List<ViTriKho> existing = viTriKhoRepository.findAllByNormalizedMaKe(rack);
        if (!existing.isEmpty() || racks.existsById(rack)) throw new IllegalArgumentException("Kệ " + rack + " đã tồn tại.");
        int levels = request.soTang() == null ? 4 : request.soTang();
        int bins = request.soOViTang() == null ? 5 : request.soOViTang();
        int capacity = request.sucChuaMoiO() == null ? 50 : request.sucChuaMoiO();
        if (levels < 1 || levels > 50 || bins < 1 || bins > 50 || (long) levels * bins > 2500) {
            throw new IllegalArgumentException("Số tầng và số ô mỗi tầng phải từ 1 đến 50 (tối đa 2.500 ô mỗi kệ).");
        }
        if (capacity < 1 || capacity > 100000) {
            throw new IllegalArgumentException("Sức chứa mỗi ô phải từ 1 đến 100.000 sản phẩm.");
        }
        Set<Integer> categoryIds = validateCategorySelection(request.danhMucChoPhep());
        KeLuuTru config = new KeLuuTru();
        config.setMaKe(rack);
        config.setSoTang(levels);
        config.setSoOViTang(bins);
        config.setSucChuaMoiO(capacity);
        config.setDanhMucChoPhep(categoryIds);
        racks.save(config);
        List<ViTriKho> slots = new ArrayList<>(levels * bins);
        for (int level = 1; level <= levels; level++) {
            for (int bin = 1; bin <= bins; bin++) {
                ViTriKho slot = new ViTriKho();
                slot.setKhuVuc("Kho chính");
                slot.setMaKe(rack);
                slot.setTang(level);
                slot.setViTriO(bin);
                slot.setSucChua(capacity);
                slot.setDanhMucChoPhep(categoryIds.stream().sorted().toList());
                String code = String.format(Locale.ROOT, "%s-T%d-%02d", rack, level, bin);
                if (viTriKhoRepository.existsByMaViTriCodeIgnoreCase(code)) {
                    throw new IllegalArgumentException("Mã vị trí " + code + " đã được sử dụng.");
                }
                slot.setMaViTriCode(code);
                slots.add(slot);
            }
        }
        return viTriKhoRepository.saveAll(slots);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<ViTriKho> capNhatDayKe(String maKe, TaoKeLuuTruRequest request) {
        if (request == null || maKe == null || maKe.isBlank()) {
            throw new IllegalArgumentException("Thông tin kệ không hợp lệ.");
        }
        String rack = maKe.trim().toUpperCase(Locale.ROOT);
        if (request.maKe() != null && !rack.equalsIgnoreCase(request.maKe().trim())) {
            throw new IllegalArgumentException("Không thể đổi mã kệ khi chỉnh sửa.");
        }

        viTriKhoRepository.lockAll();
        List<ViTriKho> existing = viTriKhoRepository.findAllByNormalizedMaKe(rack);
        if (existing.isEmpty()) throw new NoSuchElementException("Không tìm thấy dãy kệ.");

        int levels = request.soTang() == null ? 4 : request.soTang();
        int bins = request.soOViTang() == null ? 5 : request.soOViTang();
        int capacity = request.sucChuaMoiO() == null ? 50 : request.sucChuaMoiO();
        if (levels < 1 || levels > 50 || bins < 1 || bins > 50 || (long) levels * bins > 2500) {
            throw new IllegalArgumentException("Số tầng và số ô mỗi tầng phải từ 1 đến 50 (tối đa 2.500 ô mỗi kệ).");
        }
        if (capacity < 1 || capacity > 100000) {
            throw new IllegalArgumentException("Sức chứa mỗi ô phải từ 1 đến 100.000 sản phẩm.");
        }
        Set<Integer> categoryIds = validateCategorySelection(request.danhMucChoPhep());

        List<TonLo> activeLots = tonLo();
        List<HangHoa> products = hangHoaRepository.findAll();
        Map<String, Long> trackedByProduct = new HashMap<>();
        activeLots.forEach(lot -> trackedByProduct.merge(lot.getMaHH(), (long) lot.getConLai(), Long::sum));
        Set<String> slotCodes = existing.stream()
                .map(slot -> slot.getMaViTriCode().toUpperCase(Locale.ROOT))
                .collect(Collectors.toSet());

        for (ViTriKho slot : existing) {
            String code = slot.getMaViTriCode().toUpperCase(Locale.ROOT);
            boolean removed = slot.getTang() > levels || slot.getViTriO() > bins;
            boolean hasProduct = products.stream().anyMatch(product -> product.getViTriKe() != null
                    && product.getViTriKe().equalsIgnoreCase(code));
            boolean hasStock = activeLots.stream().anyMatch(lot -> lot.getViTri() != null
                    && lot.getViTri().equalsIgnoreCase(code));
            if (removed && (hasProduct || hasStock)) {
                throw new IllegalArgumentException("Không thể giảm kích thước kệ vì vị trí " + code + " đang được sử dụng.");
            }
            if (!removed && stockQuantityAt(code, activeLots, products, trackedByProduct) > capacity) {
                throw new IllegalArgumentException("Sức chứa mới thấp hơn lượng hàng tại vị trí " + code + ".");
            }
        }

        if (!categoryIds.isEmpty()) {
            for (HangHoa product : products) {
                boolean storedInRack = product.getViTriKe() != null
                        && slotCodes.contains(product.getViTriKe().toUpperCase(Locale.ROOT));
                if (!storedInRack) {
                    storedInRack = activeLots.stream().anyMatch(lot -> product.getMaHH().equals(lot.getMaHH())
                            && lot.getViTri() != null && slotCodes.contains(lot.getViTri().toUpperCase(Locale.ROOT)));
                }
                if (storedInRack && !categoryIds.contains(product.getMaDM())) {
                    throw new IllegalArgumentException("Không thể bỏ danh mục của hàng hóa " + product.getMaHH()
                            + " đang lưu trên kệ " + rack + ".");
                }
            }
        }

        KeLuuTru config = racks.findById(rack).orElseGet(() -> {
            KeLuuTru created = new KeLuuTru();
            created.setMaKe(rack);
            return created;
        });
        config.setSoTang(levels);
        config.setSoOViTang(bins);
        config.setSucChuaMoiO(capacity);
        config.setDanhMucChoPhep(categoryIds);
        racks.save(config);

        List<ViTriKho> removedSlots = existing.stream()
                .filter(slot -> slot.getTang() > levels || slot.getViTriO() > bins)
                .toList();
        viTriKhoRepository.deleteAll(removedSlots);
        Map<String, ViTriKho> byPosition = existing.stream()
                .filter(slot -> !removedSlots.contains(slot))
                .collect(Collectors.toMap(slot -> slot.getTang() + ":" + slot.getViTriO(), slot -> slot));
        List<ViTriKho> updated = new ArrayList<>(levels * bins);
        for (int level = 1; level <= levels; level++) {
            for (int bin = 1; bin <= bins; bin++) {
                String position = level + ":" + bin;
                ViTriKho slot = byPosition.get(position);
                if (slot == null) {
                    slot = new ViTriKho();
                    slot.setKhuVuc("Kho chính");
                    slot.setMaKe(rack);
                    slot.setTang(level);
                    slot.setViTriO(bin);
                    slot.setMaViTriCode(String.format(Locale.ROOT, "%s-T%d-%02d", rack, level, bin));
                    if (viTriKhoRepository.existsByMaViTriCodeIgnoreCase(slot.getMaViTriCode())) {
                        throw new IllegalArgumentException("Mã vị trí " + slot.getMaViTriCode() + " đã được sử dụng.");
                    }
                }
                slot.setSucChua(capacity);
                slot.setDanhMucChoPhep(categoryIds.stream().sorted().toList());
                updated.add(slot);
            }
        }
        return viTriKhoRepository.saveAll(updated);
    }

    private long stockQuantityAt(String code, List<TonLo> activeLots, List<HangHoa> products,
            Map<String, Long> trackedByProduct) {
        long quantity = activeLots.stream()
                .filter(lot -> lot.getViTri() != null && lot.getViTri().equalsIgnoreCase(code))
                .mapToLong(TonLo::getConLai).sum();
        for (HangHoa product : products) {
            if (product.getViTriKe() != null && product.getViTriKe().equalsIgnoreCase(code)) {
                quantity += Math.max(0, product.getSoLuongTon() - trackedByProduct.getOrDefault(product.getMaHH(), 0L));
            }
        }
        return quantity;
    }

    private Set<Integer> validateCategorySelection(List<Integer> requested) {
        if (requested != null && requested.stream().anyMatch(java.util.Objects::isNull)) {
            throw new IllegalArgumentException("Danh mục được chọn không hợp lệ.");
        }
        Set<Integer> categoryIds = requested == null ? new HashSet<>() : new HashSet<>(requested);
        if (!categoryIds.isEmpty()) {
            List<DanhMuc> found = categories.findAllById(categoryIds);
            if (found.size() != categoryIds.size()
                    || found.stream().anyMatch(category -> !DanhMuc.HOAT_DONG.equals(category.getTrangThai()))) {
                throw new IllegalArgumentException("Danh mục được chọn không tồn tại hoặc đã ngừng hoạt động.");
            }
        }
        return categoryIds;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void xoaDayKe(String maKe) {
        if (maKe == null || maKe.isBlank()) throw new IllegalArgumentException("Vui lòng chọn dãy kệ cần xóa.");
        String normalizedRack = maKe.trim();
        viTriKhoRepository.lockAll();
        List<ViTriKho> rackSlots = viTriKhoRepository.findAllByNormalizedMaKe(normalizedRack);
        if (rackSlots.isEmpty()) throw new NoSuchElementException("Không tìm thấy dãy kệ.");
        String rackPrefix = normalizedRack.toUpperCase(Locale.ROOT) + "-T";
        boolean hasProducts = hangHoaRepository.findAll().stream()
                .filter(product -> product.getViTriKe() != null)
                .map(product -> product.getViTriKe().trim().toUpperCase(Locale.ROOT))
                .anyMatch(location -> location.equals(normalizedRack.toUpperCase(Locale.ROOT))
                        || location.startsWith(rackPrefix)
                        || rackSlots.stream().anyMatch(slot -> slot.getMaViTriCode() != null
                                && slot.getMaViTriCode().equalsIgnoreCase(location)));
        boolean hasLots = tonLo().stream().anyMatch(l -> rackSlots.stream()
                .anyMatch(slot -> slot.getMaViTriCode().equalsIgnoreCase(l.getViTri())));
        if (hasProducts || hasLots) throw new IllegalArgumentException("Không thể xóa kệ có sản phẩm.");
        viTriKhoRepository.deleteAll(rackSlots);
        racks.deleteById(normalizedRack.toUpperCase(Locale.ROOT));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public HangHoa chuyenViTri(String maHH, String maViTriCode, String tuViTri, Integer soLuong) {
        if (maViTriCode == null || maViTriCode.isBlank()) {
            throw new IllegalArgumentException("Vui lòng chọn vị trí mới.");
        }
        if (tuViTri == null || tuViTri.isBlank() || soLuong == null || soLuong < 1) {
            throw new IllegalArgumentException("Vui lòng chọn vị trí nguồn và số lượng chuyển hợp lệ.");
        }
        // Khóa theo thứ tự mã hàng để xử lý cả vị trí cũ còn sót sau khi xuất hết.
        Set<String> productIds = new java.util.TreeSet<>();
        productIds.add(maHH);
        hangHoaRepository.findAll().stream()
                .filter(item -> item.getViTriKe() != null
                        && item.getViTriKe().equalsIgnoreCase(maViTriCode.trim()))
                .map(HangHoa::getMaHH).forEach(productIds::add);
        Map<String, HangHoa> lockedProducts = new HashMap<>();
        for (String id : productIds) {
            hangHoaRepository.lockById(id).ifPresent(item -> lockedProducts.put(id, item));
        }
        HangHoa product = lockedProducts.get(maHH);
        if (product == null) throw new NoSuchElementException("Không tìm thấy hàng hóa.");
        viTriKhoRepository.lockAll();
        ViTriKho destination = viTriKhoRepository.findByMaViTriCodeIgnoreCase(maViTriCode.trim())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy vị trí kho."));
        if (destination.getMaViTriCode().equalsIgnoreCase(tuViTri.trim())) {
            throw new IllegalArgumentException("Vị trí mới phải khác vị trí hiện tại.");
        }
        if (product.getMaHH() == null) throw new IllegalArgumentException("Mã hàng hóa không hợp lệ.");
        requireCategoryAllowed(destination, product.getMaDM());
        for (HangHoa item : lockedProducts.values()) {
            if (!item.getMaHH().equals(maHH) && item.getViTriKe() != null
                    && item.getViTriKe().equalsIgnoreCase(destination.getMaViTriCode())
                    && Integer.valueOf(0).equals(item.getSoLuongTon())
                    && stock.existsByMaHH(item.getMaHH())
                    && stock.findByMaHHOrderById(item.getMaHH()).stream().noneMatch(lot -> lot.getConLai() > 0)) {
                item.setViTriKe(null);
            }
        }
        boolean occupied = hangHoaRepository.findAll().stream()
                .anyMatch(item -> !item.getMaHH().equals(maHH)
                        && item.getViTriKe() != null
                        && item.getViTriKe().equalsIgnoreCase(destination.getMaViTriCode()));
        if (occupied) throw new IllegalArgumentException("Vị trí này đã có sản phẩm.");
        List<TonLo> active = tonLo();
        List<TonLo> moving = active.stream().filter(l -> l.getMaHH().equals(maHH)
                && tuViTri.equalsIgnoreCase(l.getViTri())).toList();
        long available = moving.stream().mapToLong(TonLo::getConLai).sum();
        if (soLuong > available) throw new IllegalArgumentException("Số lượng chuyển vượt quá số hàng có tại ô nguồn.");
        boolean movingHome = tuViTri.equalsIgnoreCase(product.getViTriKe());
        String code = destination.getMaViTriCode();
        List<TonLo> stored = active.stream().filter(l -> code.equalsIgnoreCase(l.getViTri())).toList();
        long quantity = soLuong + stored.stream().mapToLong(TonLo::getConLai).sum();
        List<TonLo> selected = new ArrayList<>();
        int remaining = soLuong;
        for (TonLo lot : moving) {
            if (remaining == 0) break;
            selected.add(lot);
            remaining -= Math.min(remaining, lot.getConLai());
        }
        if (quantity > destination.getSucChua() || stored.stream().anyMatch(l -> !l.getMaHH().equals(maHH))
                || java.util.stream.Stream.concat(stored.stream(), selected.stream()).map(TonLo::getTinhTrang).distinct().count() > 1)
            throw new IllegalArgumentException("Ô đích thiếu sức chứa hoặc không phù hợp với tình trạng lô hàng.");
        remaining = soLuong;
        for (TonLo lot : selected) {
            int moved = Math.min(remaining, lot.getConLai());
            if (moved == lot.getConLai()) {
                lot.setViTri(code);
            } else {
                TonLo split = new TonLo();
                split.setMaPN(lot.getMaPN());
                split.setMaDong(lot.getMaDong());
                split.setMaHH(lot.getMaHH());
                split.setMaLo(lot.getMaLo());
                split.setNgaySanXuat(lot.getNgaySanXuat());
                split.setHanSuDung(lot.getHanSuDung());
                split.setTinhTrang(lot.getTinhTrang());
                split.setNgayNhap(lot.getNgayNhap());
                split.setViTri(code);
                split.setViTriNhap(lot.getViTriNhap());
                split.setSoLuongNhap(moved);
                split.setConLai(moved);
                lot.setSoLuongNhap(lot.getSoLuongNhap() - moved);
                lot.setConLai(lot.getConLai() - moved);
                stock.save(split);
            }
            remaining -= moved;
        }
        if (movingHome && soLuong == available) product.setViTriKe(code);
        return hangHoaRepository.save(product);
    }

    public void requireCategoryAllowed(ViTriKho slot, Integer categoryId) {
        racks.findById(slot.getMaKe()).ifPresent(rack -> {
            Set<Integer> allowed = rack.getDanhMucChoPhep();
            if (!allowed.isEmpty() && !allowed.contains(categoryId)) {
                throw new IllegalArgumentException("Kệ " + rack.getMaKe() + " không nhận danh mục này.");
            }
        });
    }
}
