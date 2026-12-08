package com.qlykho.service;

import com.qlykho.dto.PhieuNhapChiTietResponse;
import com.qlykho.repository.DongNhapKhoRepository;
import com.qlykho.repository.PhieuNhapRepository;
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

    public ChiTietPhieuNhapService(
            PhieuNhapRepository phieuNhapRepository, DongNhapKhoRepository chiTietPhieuNhapRepository,
            PhanBoViTriNhapRepository locationAllocations, TonLoRepository stock
    ) {
        this.stock = stock;
        this.phieuNhapRepository = phieuNhapRepository;
        this.chiTietPhieuNhapRepository = chiTietPhieuNhapRepository;
        this.locationAllocations = locationAllocations;
    }

    @Transactional(readOnly = true)
    public PhieuNhapChiTietResponse layChiTietPhieuNhap(Integer maPN) {
        return phieuNhapRepository.findById(maPN)
                .map(phieuNhap -> {
                    var lines = chiTietPhieuNhapRepository.findByMaPNOrderByMaDong(maPN);
                    lines.forEach(line -> line.setPhanBoViTri(
                            locationAllocations.findByMaDongOrderById(line.getMaDong())));
                    return new PhieuNhapChiTietResponse(phieuNhap, lines, stock.findByMaPNOrderById(maPN));
                })
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu nhập."));
    }
}
