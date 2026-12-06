package com.qlykho.repository;

import com.qlykho.entity.DongLayHang;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DongLayHangRepository extends JpaRepository<DongLayHang, Long> {
    List<DongLayHang> findByMaPXOrderByKhuVucAscMaKeAscTangAscViTriOAscIdAsc(Integer maPX);
    void deleteByMaPX(Integer maPX);
}
