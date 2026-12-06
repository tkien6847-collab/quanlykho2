package com.qlykho.repository;

import com.qlykho.entity.DongNhapKho;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DongNhapKhoRepository extends JpaRepository<DongNhapKho, Long> {
    List<DongNhapKho> findByMaPNOrderByMaDong(Integer maPN);
    void deleteByMaPN(Integer maPN);

    @Query("select sum(detail.soLuongNhap) from DongNhapKho detail, PhieuNhap document " +
            "where detail.maPN = document.maPN and document.trangThai = 'Đã duyệt' and document.ngayNhap = :date")
    Long sumQuantityByDate(@Param("date") LocalDate date);

    @Query("select sum(detail.soLuongNhap) from DongNhapKho detail, PhieuNhap document " +
            "where detail.maPN = document.maPN and document.trangThai = 'Đã duyệt' and document.ngayNhap between :startDate and :endDate")
    Long sumQuantityByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("select detail.maHH, sum(detail.soLuongNhap) from DongNhapKho detail, PhieuNhap document " +
            "where detail.maPN = document.maPN and document.trangThai = 'Đã duyệt' and document.ngayNhap between :startDate and :endDate " +
            "group by detail.maHH")
    List<Object[]> sumQuantityByProductAndDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("select document.ngayNhap, sum(detail.soLuongNhap) from DongNhapKho detail, PhieuNhap document " +
            "where detail.maPN = document.maPN and document.trangThai = 'Đã duyệt' and document.ngayNhap between :startDate and :endDate " +
            "group by document.ngayNhap")
    List<Object[]> sumQuantityByEachDate(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("select sum(detail.soLuongNhap) from DongNhapKho detail, PhieuNhap document " +
            "where detail.maPN = document.maPN and document.trangThai = 'Đã duyệt' and document.ngayNhap >= :beforeDate")
    Long sumQuantityFromDate(@Param("beforeDate") LocalDate beforeDate);
    boolean existsByMaHH(String maHH);
}
