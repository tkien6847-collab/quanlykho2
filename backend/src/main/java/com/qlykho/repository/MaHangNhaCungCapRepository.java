package com.qlykho.repository;

import com.qlykho.entity.MaHangNhaCungCap;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MaHangNhaCungCapRepository extends JpaRepository<MaHangNhaCungCap, String> {
    List<MaHangNhaCungCap> findByMaNCC(Integer maNCC);
    List<MaHangNhaCungCap> findByMaHH(String maHH);
    List<MaHangNhaCungCap> findByMaSkuIgnoreCase(String maSku);
    Optional<MaHangNhaCungCap> findByMaNCCAndMaSkuIgnoreCase(Integer maNCC, String maSku);
}
