package com.qlykho.repository;

import com.qlykho.entity.TonLo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface TonLoRepository extends JpaRepository<TonLo, Long> {
    List<TonLo> findByMaHHOrderById(String maHH);
    List<TonLo> findByMaPNOrderById(Integer maPN);
    List<TonLo> findByConLaiGreaterThan(int minimum);
    boolean existsByMaHH(String maHH);

    @Query("""
            select count(l) > 0 from TonLo l where upper(l.viTri) = upper(:slot)
            and l.conLai > 0 and (:product is null or l.maHH <> :product)
            """)
    boolean occupiedByOtherProduct(@Param("slot") String slot, @Param("product") String product);
}
