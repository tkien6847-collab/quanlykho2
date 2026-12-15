package com.qlykho.repository;

import com.qlykho.entity.PhieuXuat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Optional;

public interface PhieuXuatRepository extends JpaRepository<PhieuXuat, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuXuat p where p.maPX = :id")
    Optional<PhieuXuat> lockById(@Param("id") Integer id);

    boolean existsByMaNV(Integer maNV);

    long countByTrangThaiIgnoreCase(String trangThai);

    @Query("select count(distinct document.maPX) from PhieuXuat document, ChiTietPhieuXuat detail, HangHoa product " +
            "where detail.id.maPX = document.maPX and detail.id.maHH = product.maHH " +
            "and document.trangThai = 'Đã duyệt' and document.ngayXuat between :startDate and :endDate " +
            "and (:categoryId is null or product.maDM = :categoryId)")
    long countApprovedByDateRangeAndCategory(@Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate, @Param("categoryId") Integer categoryId);
}
