package com.qlykho.repository;

import com.qlykho.entity.NhatKyThaoTac;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface NhatKyThaoTacRepository extends JpaRepository<NhatKyThaoTac, Long> {
    @Query("""
            select log from NhatKyThaoTac log
            where (:keyword is null
                or lower(log.nguoiThucHien) like lower(concat('%', :keyword, '%'))
                or lower(log.banGhiTacDong) like lower(concat('%', :keyword, '%'))
                or lower(log.chiTiet) like lower(concat('%', :keyword, '%')))
              and (:phanHe is null or log.phanHe = :phanHe)
              and (:hanhDong is null or log.hanhDong = :hanhDong)
              and (:tuNgay is null or log.thoiGian >= :tuNgay)
              and (:denNgay is null or log.thoiGian < :denNgay)
            """)
    Page<NhatKyThaoTac> search(
            @Param("keyword") String keyword,
            @Param("phanHe") String phanHe,
            @Param("hanhDong") String hanhDong,
            @Param("tuNgay") LocalDateTime tuNgay,
            @Param("denNgay") LocalDateTime denNgay,
            Pageable pageable
    );
}
