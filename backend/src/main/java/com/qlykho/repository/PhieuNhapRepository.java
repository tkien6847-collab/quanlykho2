package com.qlykho.repository;

import com.qlykho.entity.PhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface PhieuNhapRepository extends JpaRepository<PhieuNhap, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuNhap p where p.maPN = :id")
    Optional<PhieuNhap> lockById(@Param("id") Integer id);

    boolean existsByMaNV(Integer maNV);

    long countByTrangThaiIgnoreCase(String trangThai);
}
