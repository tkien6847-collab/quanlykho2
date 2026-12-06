package com.qlykho.repository;

import com.qlykho.entity.HangHoa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

import java.util.List;

public interface HangHoaRepository extends JpaRepository<HangHoa, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from HangHoa p where p.maHH = :id")
    Optional<HangHoa> lockById(@Param("id") String id);

    List<HangHoa> findByMaDM(Integer maDM);
    boolean existsByViTriKeIgnoreCase(String viTriKe);
}
