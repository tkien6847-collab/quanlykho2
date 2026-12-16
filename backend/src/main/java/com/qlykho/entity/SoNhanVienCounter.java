package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "SO_NHAN_VIEN_COUNTER")
public class SoNhanVienCounter {
    @Id
    @Column(name = "Id")
    private Integer id;

    @Column(name = "SoCuoi", nullable = false)
    private Integer soCuoi;
}
