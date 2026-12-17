package com.qlykho.repository;

import com.qlykho.entity.NhaCungCap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NhaCungCapRepository extends JpaRepository<NhaCungCap, Integer> {
    java.util.List<NhaCungCap> findAllByMaNccCodeStartingWith(String prefix);

    @Query("select distinct supplier from NhaCungCap supplier join supplier.matHang product " +
            "where product.maHH = :maHH and supplier.trangThai = :trangThai order by supplier.tenNCC")
    java.util.List<NhaCungCap> findActiveByProduct(@Param("maHH") String maHH,
            @Param("trangThai") String trangThai);
}
