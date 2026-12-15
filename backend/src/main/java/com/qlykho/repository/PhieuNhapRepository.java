package com.qlykho.repository;

import com.qlykho.entity.PhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Optional;

public interface PhieuNhapRepository extends JpaRepository<PhieuNhap, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuNhap p where p.maPN = :id")
    Optional<PhieuNhap> lockById(@Param("id") Integer id);

    boolean existsByMaNV(Integer maNV);

    long countByTrangThaiIgnoreCase(String trangThai);

    @Query("select count(distinct document.maPN) from PhieuNhap document, DongNhapKho detail, HangHoa product " +
            "where detail.maPN = document.maPN and detail.maHH = product.maHH " +
            "and document.trangThai = 'Đã duyệt' and document.ngayNhap between :startDate and :endDate " +
            "and (:categoryId is null or product.maDM = :categoryId)")
    long countApprovedByDateRangeAndCategory(@Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate, @Param("categoryId") Integer categoryId);
}
