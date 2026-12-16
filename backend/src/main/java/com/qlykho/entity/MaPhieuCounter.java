package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "MA_PHIEU_COUNTER")
public class MaPhieuCounter {
    @Id
    @Column(name = "Khoa", length = 11)
    private String khoa;

    @Column(name = "SoCuoi", nullable = false)
    private Integer soCuoi;
}
