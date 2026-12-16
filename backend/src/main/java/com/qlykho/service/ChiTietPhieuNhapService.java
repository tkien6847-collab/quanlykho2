package com.qlykho.service;

import com.qlykho.dto.PhieuNhapChiTietResponse;
import com.qlykho.repository.DongNhapKhoRepository;
import com.qlykho.repository.PhieuNhapRepository;
import com.qlykho.repository.NhanVienRepository;
import com.qlykho.repository.PhanBoViTriNhapRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.qlykho.repository.TonLoRepository;
import java.util.NoSuchElementException;

@Service
public class ChiTietPhieuNhapService {
    private final PhieuNhapRepository phieuNhapRepository;
    private final DongNhapKhoRepository chiTietPhieuNhapRepository;
    private final PhanBoViTriNhapRepository locationAllocations;

    private final TonLoRepository stock;
    private final NhanVienRepository staffRepository;

    public ChiTietPhieuNhapService(
            PhieuNhapRepository phieuNhapRepository, DongNhapKhoRepository chiTietPhieuNhapRepository,
            PhanBoViTriNhapRepository locationAllocations, TonLoRepository stock,
            NhanVienRepository staffRepository
    ) {
        this.stock = stock;
        this.phieuNhapRepository = phieuNhapRepository;
        this.chiTietPhieuNhapRepository = chiTietPhieuNhapRepository;
        this.locationAllocations = locationAllocations;
        this.staffRepository = staffRepository;
    }

    @Transactional(readOnly = true)
    public PhieuNhapChiTietResponse layChiTietPhieuNhap(Integer maPN) {
        return phieuNhapRepository.findById(maPN)
                .map(phieuNhap -> {
                    staffRepository.findById(phieuNhap.getMaNV()).ifPresent(person -> {
                        phieuNhap.setTenNguoiLap(person.getHoTen());
                        phieuNhap.setSoNguoiLap(person.getSoHienThi());
                    });
                    var lines = chiTietPhieuNhapRepository.findByMaPNOrderByMaDong(maPN);
                    lines.forEach(line -> line.setPhanBoViTri(
                            locationAllocations.findByMaDongOrderById(line.getMaDong())));
                    return new PhieuNhapChiTietResponse(phieuNhap, lines, stock.findByMaPNOrderById(maPN));
                })
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu nhập."));
    }
}
