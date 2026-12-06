package com.qlykho.repository;

import com.qlykho.entity.ViTriKho;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ViTriKhoRepository extends JpaRepository<ViTriKho, Integer> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from ViTriKho v order by v.maViTri")
    List<ViTriKho> lockAll();

    List<ViTriKho> findAllByOrderByMaKeAscTangAscViTriOAsc();
    List<ViTriKho> findAllByMaKeIgnoreCaseOrderByTangAscViTriOAsc(String maKe);
    List<ViTriKho> findAllByMaKeIgnoreCase(String maKe);
    @Query("select v from ViTriKho v where upper(trim(v.maKe)) = upper(trim(:maKe))")
    List<ViTriKho> findAllByNormalizedMaKe(@Param("maKe") String maKe);
    Optional<ViTriKho> findByMaViTriCodeIgnoreCase(String maViTriCode);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<ViTriKho> findLockedByMaViTriCodeIgnoreCase(String maViTriCode);
    boolean existsByMaViTriCodeIgnoreCase(String maViTriCode);
}
