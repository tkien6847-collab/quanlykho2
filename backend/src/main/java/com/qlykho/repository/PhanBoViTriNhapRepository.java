package com.qlykho.repository;

import com.qlykho.entity.PhanBoViTriNhap;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PhanBoViTriNhapRepository extends JpaRepository<PhanBoViTriNhap, Long> {
    List<PhanBoViTriNhap> findByMaDongOrderById(Long maDong);
    void deleteByMaDongIn(List<Long> maDongs);
}
