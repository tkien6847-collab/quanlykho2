package com.qlykho.service;

import com.qlykho.dto.PhieuNhapChiTietResponse;
import com.qlykho.repository.DongNhapKhoRepository;
import com.qlykho.repository.PhieuNhapRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.qlykho.repository.TonLoRepository;
import java.util.NoSuchElementException;

@Service
public class ChiTietPhieuNhapService {
    private final PhieuNhapRepository phieuNhapRepository;
    private final DongNhapKhoRepository chiTietPhieuNhapRepository;

    private final TonLoRepository stock;

    public ChiTietPhieuNhapService(
            PhieuNhapRepository phieuNhapRepository,
            DongNhapKhoRepository chiTietPhieuNhapRepository, TonLoRepository stock
    ) {
        this.stock = stock;
        this.phieuNhapRepository = phieuNhapRepository;
        this.chiTietPhieuNhapRepository = chiTietPhieuNhapRepository;
    }

    @Transactional(readOnly = true)
    public PhieuNhapChiTietResponse layChiTietPhieuNhap(Integer maPN) {
        return phieuNhapRepository.findById(maPN)
                .map(phieuNhap -> new PhieuNhapChiTietResponse(
                        phieuNhap,
                        chiTietPhieuNhapRepository.findByMaPNOrderByMaDong(maPN),
                        stock.findByMaPNOrderById(maPN)
                ))
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu nhập."));
    }
}
