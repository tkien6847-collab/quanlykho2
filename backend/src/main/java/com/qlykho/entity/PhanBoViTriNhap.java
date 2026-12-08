package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(name = "PHANBOVITRINHAP", indexes = @Index(columnList = "maDong"))
public class PhanBoViTriNhap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long maDong;

    @Column(nullable = false, length = 50)
    private String maViTriCode;

    @Column(nullable = false)
    private Integer soLuong;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getMaDong() { return maDong; }
    public void setMaDong(Long maDong) { this.maDong = maDong; }
    public String getMaViTriCode() { return maViTriCode; }
    public void setMaViTriCode(String maViTriCode) { this.maViTriCode = maViTriCode; }
    public Integer getSoLuong() { return soLuong; }
    public void setSoLuong(Integer soLuong) { this.soLuong = soLuong; }
}
