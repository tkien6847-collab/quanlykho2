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
                or lower(case when locate(' (', log.nguoiThucHien) > 0
                    then substring(log.nguoiThucHien, 1, locate(' (', log.nguoiThucHien) - 1)
                    else log.nguoiThucHien end) like lower(concat('%', :keyword, '%')) escape '!')
              and (:phanHe is null or log.phanHe = :phanHe)
              and (:hanhDong is null or log.hanhDong = :hanhDong)
              and (:trangThai is null or log.duLieuMoi like concat('%"trangThai":"', :trangThai, '"%'))
              and (:vaiTro is null
                or (:vaiTro = 'ADMIN' and (lower(log.nguoiThucHien) like '% (admin)' or lower(log.nguoiThucHien) like '% (quản trị%'))
                or (:vaiTro = 'MANAGER' and (lower(log.nguoiThucHien) like '% (quản lý)' or lower(log.nguoiThucHien) like '% (manager)'))
                or (:vaiTro = 'EMPLOYEE' and (lower(log.nguoiThucHien) like '% (nhân viên)' or lower(log.nguoiThucHien) like '% (employee)')))
              and (:tuNgay is null or log.thoiGian >= :tuNgay)
              and (:denNgay is null or log.thoiGian < :denNgay)
            """)
    Page<NhatKyThaoTac> search(
            @Param("keyword") String keyword,
            @Param("phanHe") String phanHe,
            @Param("hanhDong") String hanhDong,
            @Param("trangThai") String trangThai,
            @Param("vaiTro") String vaiTro,
            @Param("tuNgay") LocalDateTime tuNgay,
            @Param("denNgay") LocalDateTime denNgay,
            Pageable pageable
    );
}
