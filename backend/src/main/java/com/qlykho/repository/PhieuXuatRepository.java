package com.qlykho.repository;

import com.qlykho.entity.PhieuXuat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface PhieuXuatRepository extends JpaRepository<PhieuXuat, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuXuat p where p.maPX = :id")
    Optional<PhieuXuat> lockById(@Param("id") Integer id);

    boolean existsByMaNV(Integer maNV);

    long countByTrangThaiIgnoreCase(String trangThai);
}
