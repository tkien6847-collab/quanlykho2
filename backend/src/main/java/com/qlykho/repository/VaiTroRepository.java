package com.qlykho.repository;

import com.qlykho.entity.VaiTro;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface VaiTroRepository extends JpaRepository<VaiTro, Integer> {
    Optional<VaiTro> findByTenVaiTro(String tenVaiTro);

    @Modifying
    @Query(value = """
            INSERT INTO VAITRO (TenVaiTro, MoTa) VALUES (:name, :description)
            ON DUPLICATE KEY UPDATE TenVaiTro = TenVaiTro
            """, nativeQuery = true)
    void insertIfAbsent(@Param("name") String name, @Param("description") String description);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<VaiTro> findLockedByTenVaiTro(String tenVaiTro);

    default VaiTro findOrCreate(String name, String description) {
        return findByTenVaiTro(name).orElseGet(() -> {
            insertIfAbsent(name, description);
            // A locking read sees the winning insert even under MySQL REPEATABLE READ.
            return findLockedByTenVaiTro(name).orElseThrow();
        });
    }
}
