package com.qlykho.repository;

import com.qlykho.entity.ChiTietPhieuNhap;
import com.qlykho.entity.ChiTietPhieuNhapId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChiTietPhieuNhapRepository extends JpaRepository<ChiTietPhieuNhap, ChiTietPhieuNhapId> {
    List<ChiTietPhieuNhap> findById_MaPN(Integer maPN);
}
