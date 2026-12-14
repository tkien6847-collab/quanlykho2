package com.qlykho.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "DONGNHAPKHO", indexes = @Index(columnList = "maPN"))
public class DongNhapKho {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long maDong;

    @Column
    private Integer maPN;

    @Column(name = "MaHH", columnDefinition = "varchar(128) character set utf8mb4 collate utf8mb4_bin")
    private String maHH;

    @Column(length = 60)
    private String maLo;

    @Column
    private LocalDate ngaySanXuat;

    @Column
    private LocalDate hanSuDung;

    @Column(length = 20)
    private String tinhTrang;

    @Column
    private Integer soLuongNhap;

    @Column(precision = 19, scale = 0)
    private BigDecimal donGiaNhap;

    @Transient
    private List<PhanBoViTriNhap> phanBoViTri = new ArrayList<>();

    public Long getMaDong() { return maDong; }
    public void setMaDong(Long maDong) { this.maDong = maDong; }
    public Integer getMaPN() { return maPN; }
    public void setMaPN(Integer maPN) { this.maPN = maPN; }
    public String getMaHH() { return maHH; }
    public void setMaHH(String maHH) { this.maHH = maHH; }
    public String getMaLo() { return maLo; }
    public void setMaLo(String maLo) { this.maLo = maLo; }
    public LocalDate getNgaySanXuat() { return ngaySanXuat; }
    public void setNgaySanXuat(LocalDate ngaySanXuat) { this.ngaySanXuat = ngaySanXuat; }
    public LocalDate getHanSuDung() { return hanSuDung; }
    public void setHanSuDung(LocalDate hanSuDung) { this.hanSuDung = hanSuDung; }
    public String getTinhTrang() { return tinhTrang; }
    public void setTinhTrang(String tinhTrang) { this.tinhTrang = tinhTrang; }
    public Integer getSoLuongNhap() { return soLuongNhap; }
    public void setSoLuongNhap(Integer soLuongNhap) { this.soLuongNhap = soLuongNhap; }
    public BigDecimal getDonGiaNhap() { return donGiaNhap; }
    public void setDonGiaNhap(BigDecimal donGiaNhap) { this.donGiaNhap = donGiaNhap; }
    public List<PhanBoViTriNhap> getPhanBoViTri() { return phanBoViTri; }
    public void setPhanBoViTri(List<PhanBoViTriNhap> phanBoViTri) { this.phanBoViTri = phanBoViTri; }

    public ChiTietPhieuNhapId getId() { return new ChiTietPhieuNhapId(maPN, maHH); }
}
