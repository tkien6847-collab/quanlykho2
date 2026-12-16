package com.qlykho.service;

import com.qlykho.entity.*;
import com.qlykho.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import static com.qlykho.service.QuyTrinhKho.*;

@Service
class SoKho {
    private final HangHoaRepository products;
    private final ViTriKhoRepository slots;
    private final KeLuuTruRepository racks;
    private final TonLoRepository stock;
    private final PhanBoViTriNhapRepository locationAllocations;
    private final DongLayHangRepository picks;

    SoKho(HangHoaRepository products, ViTriKhoRepository slots, KeLuuTruRepository racks, TonLoRepository stock,
            PhanBoViTriNhapRepository locationAllocations, DongLayHangRepository picks) {
        this.products = products;
        this.slots = slots;
        this.racks = racks;
        this.stock = stock;
        this.locationAllocations = locationAllocations;
        this.picks = picks;
    }

    private static final Comparator<ViTriKho> ROUTE = Comparator.comparing(ViTriKho::getKhuVuc)
            .thenComparing(ViTriKho::getMaKe).thenComparing(ViTriKho::getTang).thenComparing(ViTriKho::getViTriO);
    private static final Comparator<TonLo> EXPIRY_THEN_RECEIPT = Comparator
            .comparing(TonLo::getHanSuDung, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(TonLo::getNgayNhap, Comparator.nullsFirst(Comparator.naturalOrder()))
            .thenComparing(TonLo::getId);

    // All posting paths acquire product locks in the same order before accessing their lots.
    private Map<String, HangHoa> lockProducts(List<String> ids) {
        Map<String, HangHoa> result = new HashMap<>();
        for (String id : new TreeSet<>(ids)) {
            result.put(id, products.lockById(id).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy hàng #" + id)));
        }
        return result;
    }

    void receive(PhieuNhap receipt, List<DongNhapKho> lines) {
        require(!lines.isEmpty(), "Phiếu nhập chưa có hàng.");
        Map<String, HangHoa> items = lockProducts(lines.stream().map(DongNhapKho::getMaHH).toList());
        List<ViTriKho> locations = slots.lockAll();
        Map<String, Set<Integer>> allowedCategories = racks.findAll().stream().collect(
                java.util.stream.Collectors.toMap(rack -> rack.getMaKe().toUpperCase(Locale.ROOT),
                        KeLuuTru::getDanhMucChoPhep, (first, second) -> first));
        Map<String, String> assigned = new HashMap<>();
        products.findAll().forEach(p -> {
            if (p.getViTriKe() != null) assigned.put(p.getViTriKe().toUpperCase(Locale.ROOT), p.getMaHH());
        });
        Map<String, List<TonLo>> occupied = new HashMap<>();
        Map<String, ViTriKho> locationsByCode = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        locations.forEach(slot -> locationsByCode.put(slot.getMaViTriCode(), slot));
        for (TonLo lot : stock.findByConLaiGreaterThan(0)) {
            if (lot.getViTri() != null) occupied.computeIfAbsent(lot.getViTri().toUpperCase(Locale.ROOT), k -> new ArrayList<>()).add(lot);
        }
        for (DongNhapKho line : lines) {
            require(line.getMaLo() != null && line.getTinhTrang() != null,
                    "Phiếu cũ cần được trả lại để bổ sung mã lô và tình trạng hàng.");
            HangHoa product = items.get(line.getMaHH());
            require(!"Ngừng hoạt động".equals(product.getTrangThai()),
                    "Hàng hóa " + line.getMaHH() + " đã ngừng hoạt động, không thể nhập kho.");
            String home = product.getViTriKe();
            List<ViTriKho> ordered = locations.stream().sorted(Comparator
                    .comparing((ViTriKho s) -> !s.getMaViTriCode().equalsIgnoreCase(home)).thenComparing(ROUTE)).toList();
            int remaining = line.getSoLuongNhap();
            List<PhanBoViTriNhap> planned = locationAllocations.findByMaDongOrderById(line.getMaDong());
            if (!planned.isEmpty()) {
                for (PhanBoViTriNhap allocation : planned) {
                    String code = allocation.getMaViTriCode().toUpperCase(Locale.ROOT);
                    ViTriKho slot = locationsByCode.get(code);
                    require(slot != null, "Vị trí nhập không còn tồn tại: " + code);
                    requireCategoryAllowed(slot, product, allowedCategories);
                    require(Objects.equals(assigned.getOrDefault(code, product.getMaHH()), product.getMaHH()),
                            "Vị trí " + code + " đã được dành cho mặt hàng khác.");
                    List<TonLo> lots = occupied.computeIfAbsent(code, k -> new ArrayList<>());
                    require(lots.stream().noneMatch(l -> !l.getMaHH().equals(line.getMaHH())
                                    || !l.getTinhTrang().equals(line.getTinhTrang())),
                            "Vị trí " + code + " đang chứa mặt hàng hoặc tình trạng khác.");
                    int free = slot.getSucChua() - lots.stream().mapToInt(TonLo::getConLai).sum();
                    int quantity = allocation.getSoLuong();
                    require(quantity > 0 && quantity <= free,
                            "Vị trí " + code + " không còn đủ sức chứa. Vui lòng sửa phân bổ.");
                    saveReceivedLot(receipt, line, slot, quantity, lots);
                    remaining -= quantity;
                    if (product.getViTriKe() == null || product.getViTriKe().isBlank()) {
                        product.setViTriKe(slot.getMaViTriCode());
                    }
                }
            } else {
                for (ViTriKho slot : ordered) {
                    String code = slot.getMaViTriCode().toUpperCase(Locale.ROOT);
                    if (!categoryAllowed(slot, product, allowedCategories)) continue;
                    if (!Objects.equals(assigned.getOrDefault(code, product.getMaHH()), product.getMaHH())) continue;
                    List<TonLo> lots = occupied.computeIfAbsent(code, k -> new ArrayList<>());
                    if (lots.stream().anyMatch(l -> !l.getMaHH().equals(line.getMaHH())
                            || !l.getTinhTrang().equals(line.getTinhTrang()))) continue;
                    int free = slot.getSucChua() - lots.stream().mapToInt(TonLo::getConLai).sum();
                    if (free <= 0) continue;
                    int quantity = Math.min(free, remaining);
                    saveReceivedLot(receipt, line, slot, quantity, lots);
                    if (product.getViTriKe() == null || product.getViTriKe().isBlank()) {
                        product.setViTriKe(slot.getMaViTriCode());
                    }
                    remaining -= quantity;
                    if (remaining == 0) break;
                }
            }
            require(remaining == 0, "Thiếu vị trí phù hợp cho hàng #" + line.getMaHH() + ". Vui lòng bổ sung sức chứa.");
            product.setSoLuongTon(Math.addExact(product.getSoLuongTon(), line.getSoLuongNhap()));
        }
    }

    private void saveReceivedLot(PhieuNhap receipt, DongNhapKho line, ViTriKho slot, int quantity,
            List<TonLo> occupiedAtSlot) {
        TonLo lot = new TonLo();
        lot.setMaPN(receipt.getMaPN());
        lot.setMaDong(line.getMaDong());
        lot.setMaHH(line.getMaHH());
        lot.setMaLo(line.getMaLo());
        lot.setTinhTrang(line.getTinhTrang());
        lot.setNgaySanXuat(line.getNgaySanXuat());
        lot.setHanSuDung(line.getHanSuDung());
        lot.setNgayNhap(receipt.getNgayNhap());
        lot.setViTri(slot.getMaViTriCode());
        lot.setViTriNhap(slot.getMaViTriCode());
        lot.setSoLuongNhap(quantity);
        lot.setConLai(quantity);
        occupiedAtSlot.add(stock.save(lot));
    }

    private void requireCategoryAllowed(ViTriKho slot, HangHoa product,
            Map<String, Set<Integer>> allowedCategories) {
        require(categoryAllowed(slot, product, allowedCategories),
                "Kệ " + slot.getMaKe() + " không nhận danh mục của mặt hàng.");
    }

    private boolean categoryAllowed(ViTriKho slot, HangHoa product,
            Map<String, Set<Integer>> allowedCategories) {
        Set<Integer> allowed = allowedCategories.getOrDefault(slot.getMaKe().toUpperCase(Locale.ROOT), Set.of());
        return allowed.isEmpty() || allowed.contains(product.getMaDM());
    }

    private boolean eligible(TonLo lot, PhieuXuat issue) {
        if (lot.getNgayNhap() != null && lot.getNgayNhap().isAfter(issue.getNgayXuat())) return false;
        if (HUY.equals(issue.getLoai()) || TRA_NCC.equals(issue.getLoai())) return true;
        LocalDate today = LocalDate.now(MUI_GIO);
        LocalDate shipDate = issue.getNgayXuat().isAfter(today) ? issue.getNgayXuat() : today;
        return DAT.equals(lot.getTinhTrang()) && (lot.getHanSuDung() == null || !lot.getHanSuDung().isBefore(shipDate));
    }

    void plan(PhieuXuat issue, List<ChiTietPhieuXuat> requested) {
        Map<String, HangHoa> items = lockProducts(requested.stream().map(l -> l.getId().getMaHH()).toList());
        for (HangHoa product : items.values()) {
            require(!"Ngừng hoạt động".equals(product.getTrangThai()),
                    "Hàng hóa " + product.getMaHH() + " đã ngừng hoạt động, không thể xuất kho.");
        }
        Map<String, ViTriKho> locations = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        slots.findAll().forEach(s -> locations.put(s.getMaViTriCode(), s));
        for (ChiTietPhieuXuat line : requested) {
            String product = line.getId().getMaHH();
            int remaining = line.getSoLuongXuat();
            Comparator<TonLo> priority = EXPIRY_THEN_RECEIPT;
            if (HUY.equals(issue.getLoai()) || TRA_NCC.equals(issue.getLoai())) {
                priority = Comparator.comparing((TonLo l) -> DAT.equals(l.getTinhTrang())).thenComparing(priority);
            }
            List<TonLo> candidates = stock.findByMaHHOrderById(product).stream()
                    .filter(l -> l.getConLai() > 0 && eligible(l, issue)).sorted(priority).toList();
            for (TonLo lot : candidates) {
                ViTriKho location = lot.getViTri() == null ? null : locations.get(lot.getViTri());
                if (location == null) continue;
                int quantity = Math.min(remaining, lot.getConLai());
                DongLayHang pick = new DongLayHang();
                pick.setMaPX(issue.getMaPX());
                pick.setTonLoId(lot.getId());
                pick.setMaHH(product);
                pick.setMaLo(lot.getMaLo());
                pick.setNgaySanXuat(lot.getNgaySanXuat());
                pick.setHanSuDung(lot.getHanSuDung());
                pick.setTinhTrang(lot.getTinhTrang());
                pick.setViTri(location.getMaViTriCode());
                pick.setKhuVuc(location.getKhuVuc());
                pick.setMaKe(location.getMaKe());
                pick.setTang(location.getTang());
                pick.setViTriO(location.getViTriO());
                pick.setCanLay(quantity);
                picks.save(pick);
                remaining -= quantity;
                if (remaining == 0) break;
            }
            require(remaining == 0, "Hàng #" + product + " thiếu " + remaining + " đơn vị khả dụng tại vị trí lấy hàng.");
        }
    }

    List<DongLayHang> pickList(Integer id) {
        return picks.findByMaPXOrderByKhuVucAscMaKeAscTangAscViTriOAscIdAsc(id);
    }

    void issue(PhieuXuat issue) {
        List<DongLayHang> list = pickList(issue.getMaPX());
        require(!list.isEmpty(), "Phiếu chưa có Pick List. Hãy trả phiếu để nhân viên lập danh sách lấy hàng.");
        Map<String, HangHoa> items = lockProducts(list.stream().map(DongLayHang::getMaHH).toList());
        for (DongLayHang pick : list) {
            require(pick.getCanLay().equals(pick.getThucLay()), "Số thực lấy có sai lệch. Hãy trả phiếu để kiểm đếm lại.");
            TonLo lot = stock.findById(pick.getTonLoId()).orElseThrow();
            HangHoa product = items.get(pick.getMaHH());
            require(!"Ngừng hoạt động".equals(product.getTrangThai()),
                    "Hàng hóa " + product.getMaHH() + " đã ngừng hoạt động, không thể xuất kho.");
            int quantity = pick.getThucLay();
            require(pick.getViTri().equals(lot.getViTri()) && eligible(lot, issue)
                            && lot.getConLai() >= quantity && product.getSoLuongTon() >= quantity,
                    "Tồn khả dụng hoặc vị trí lô " + lot.getMaLo() + " đã thay đổi. Hãy trả phiếu và lập lại Pick List.");
            lot.setConLai(lot.getConLai() - quantity);
            product.setSoLuongTon(product.getSoLuongTon() - quantity);
        }
    }
}
