package com.qlykho.service;

import com.qlykho.entity.NhaCungCap;
import com.qlykho.repository.NhaCungCapRepository;
import com.qlykho.repository.HangHoaRepository;
import com.qlykho.entity.HangHoa;
import com.qlykho.entity.MaHangNhaCungCap;
import com.qlykho.repository.MaHangNhaCungCapRepository;
import com.qlykho.dto.CapNhatLienHeNhaCungCapRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.HashSet;
import java.util.NoSuchElementException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
public class NhaCungCapService {
    private final NhaCungCapRepository nhaCungCapRepository;
    private final HangHoaRepository hangHoaRepository;
    private final MaHangNhaCungCapRepository skuRepository;

    public NhaCungCapService(NhaCungCapRepository nhaCungCapRepository, HangHoaRepository hangHoaRepository,
            MaHangNhaCungCapRepository skuRepository) {
        this.nhaCungCapRepository = nhaCungCapRepository;
        this.hangHoaRepository = hangHoaRepository;
        this.skuRepository = skuRepository;
    }

    public List<NhaCungCap> layDanhSachNhaCungCap() {
        return nhaCungCapRepository.findAll().stream().peek(supplier ->
                supplier.setSoMatHangCungCap((long) supplier.getMatHang().size())).toList();
    }

    @Transactional(readOnly = true)
    public List<String> layMaHangHoa(Integer maNCC) {
        NhaCungCap supplier = nhaCungCapRepository.findById(maNCC)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhà cung cấp."));
        return supplier.getMatHang().stream().map(HangHoa::getMaHH).sorted().toList();
    }

    @Transactional
    public List<String> capNhatMatHang(Integer maNCC, List<String> maHangHoa) {
        NhaCungCap supplier = nhaCungCapRepository.findById(maNCC)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhà cung cấp."));
        if (maHangHoa == null || maHangHoa.stream().anyMatch(code -> code == null || code.isBlank())) {
            throw new IllegalArgumentException("Danh sách mặt hàng không hợp lệ.");
        }
        Set<String> codes = new HashSet<>(maHangHoa);
        List<HangHoa> products = hangHoaRepository.findAllById(codes);
        if (products.size() != codes.size()) throw new IllegalArgumentException("Có mặt hàng không tồn tại.");
        supplier.getMatHang().clear();
        supplier.getMatHang().addAll(products);
        skuRepository.deleteAll(skuRepository.findByMaNCC(maNCC).stream()
                .filter(mapping -> !codes.contains(mapping.getMaHH())).toList());
        return supplier.getMatHang().stream().map(HangHoa::getMaHH).sorted().toList();
    }

    @Transactional(readOnly = true)
    public List<MaHangNhaCungCap> laySku(Integer maNCC) {
        if (!nhaCungCapRepository.existsById(maNCC)) throw new NoSuchElementException("Không tìm thấy nhà cung cấp.");
        return skuRepository.findByMaNCC(maNCC);
    }

    @Transactional(readOnly = true)
    public List<MaHangNhaCungCap> timSku(String maSku) {
        if (maSku == null || maSku.isBlank()) return List.of();
        return skuRepository.findByMaSkuIgnoreCase(maSku.strip());
    }

    @Transactional
    public MaHangNhaCungCap luuSku(Integer maNCC, String maHH, String rawSku) {
        NhaCungCap supplier = nhaCungCapRepository.findById(maNCC)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhà cung cấp."));
        if (maHH == null || supplier.getMatHang().stream().noneMatch(item -> maHH.equals(item.getMaHH()))) {
            throw new IllegalArgumentException("Mặt hàng chưa được gắn với nhà cung cấp.");
        }
        String id = maNCC + "|" + maHH;
        String sku = rawSku == null ? "" : rawSku.strip();
        if (sku.length() > 128) throw new IllegalArgumentException("SKU nhà cung cấp tối đa 128 ký tự.");
        if (sku.isEmpty()) {
            skuRepository.findById(id).ifPresent(skuRepository::delete);
            return null;
        }
        if (skuRepository.findByMaNCCAndMaSkuIgnoreCase(maNCC, sku)
                .filter(existing -> !maHH.equals(existing.getMaHH())).isPresent()) {
            throw new IllegalArgumentException("SKU này đã gắn với mặt hàng khác của nhà cung cấp.");
        }
        MaHangNhaCungCap mapping = skuRepository.findById(id).orElseGet(MaHangNhaCungCap::new);
        mapping.setId(id);
        mapping.setMaNCC(maNCC);
        mapping.setMaHH(maHH);
        mapping.setMaSku(sku);
        return skuRepository.saveAndFlush(mapping);
    }

    @Transactional
    public NhaCungCap capNhatLienHe(Integer maNCC, CapNhatLienHeNhaCungCapRequest request) {
        if (request == null || isBlank(request.soDienThoai()) || isBlank(request.email()) || isBlank(request.diaChi())) {
            throw new IllegalArgumentException("Vui lòng nhập đầy đủ số điện thoại, email và địa chỉ.");
        }
        String phone = request.soDienThoai().strip();
        String email = request.email().strip();
        String address = request.diaChi().strip();
        if (phone.length() > 20 || email.length() > 100 || address.length() > 200) {
            throw new IllegalArgumentException("Thông tin liên hệ vượt quá độ dài cho phép.");
        }
        NhaCungCap supplier = nhaCungCapRepository.findById(maNCC)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhà cung cấp."));
        boolean duplicate = nhaCungCapRepository.findAll().stream()
                .anyMatch(other -> !other.getMaNCC().equals(maNCC)
                        && (phone.equals(other.getSoDienThoai()) || email.equalsIgnoreCase(other.getEmail())));
        if (duplicate) throw new IllegalArgumentException("Số điện thoại hoặc email đã được sử dụng.");
        supplier.setSoDienThoai(phone);
        supplier.setEmail(email);
        supplier.setDiaChi(address);
        try {
            return nhaCungCapRepository.saveAndFlush(supplier);
        } catch (DataIntegrityViolationException exception) {
            throw new IllegalArgumentException("Số điện thoại hoặc email đã được sử dụng.", exception);
        }
    }

    @Transactional
    public NhaCungCap themNhaCungCap(NhaCungCap nhaCungCap) {
        if (nhaCungCap == null
                || isBlank(nhaCungCap.getTenNCC())
                || isBlank(nhaCungCap.getSoDienThoai())
                || isBlank(nhaCungCap.getEmail())
                || isBlank(nhaCungCap.getDiaChi())) {
            throw new IllegalArgumentException("Thông tin nhà cung cấp không hợp lệ.");
        }
        nhaCungCap.setMaNCC(null);
        String prefix = "NCC-" + LocalDate.now().format(DateTimeFormatter.ofPattern("ddMMyyyy")) + "-";
        int nextSequence = nhaCungCapRepository.findAllByMaNccCodeStartingWith(prefix).stream()
                .map(NhaCungCap::getMaNccCode)
                .map(code -> code.substring(prefix.length()))
                .mapToInt(Integer::parseInt)
                .max()
                .orElse(0) + 1;
        nhaCungCap.setMaNccCode(prefix + String.format(java.util.Locale.ROOT, "%02d", nextSequence));
        nhaCungCap.setTrangThai(NhaCungCap.HOAT_DONG);
        return nhaCungCapRepository.save(nhaCungCap);
    }

    @Transactional
    public NhaCungCap capNhatTrangThai(Integer maNCC, String trangThai) {
        if (!NhaCungCap.HOAT_DONG.equals(trangThai) && !NhaCungCap.NGUNG_HOAT_DONG.equals(trangThai)) {
            throw new IllegalArgumentException("Trạng thái nhà cung cấp không hợp lệ.");
        }
        NhaCungCap nhaCungCap = nhaCungCapRepository.findById(maNCC)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhà cung cấp."));
        nhaCungCap.setTrangThai(trangThai);
        return nhaCungCap;
    }

    public void xoaNhaCungCap(Integer maNCC) {
        if (!nhaCungCapRepository.existsById(maNCC)) {
            throw new NoSuchElementException("Không tìm thấy nhà cung cấp.");
        }
        skuRepository.deleteAll(skuRepository.findByMaNCC(maNCC));
        nhaCungCapRepository.deleteById(maNCC);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
