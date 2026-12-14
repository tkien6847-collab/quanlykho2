package com.qlykho.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "TONLO", indexes = @Index(columnList = "maHH"))
public class TonLo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private Integer maPN;

    @Column
    private Long maDong;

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
    private LocalDate ngayNhap;

    @Column(length = 50)
    private String viTri;

    @Column(length = 50)
    private String viTriNhap;

    @Column
    private Integer soLuongNhap;

    @Column
    private Integer conLai;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Integer getMaPN() { return maPN; }
    public void setMaPN(Integer maPN) { this.maPN = maPN; }
    public Long getMaDong() { return maDong; }
    public void setMaDong(Long maDong) { this.maDong = maDong; }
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
    public LocalDate getNgayNhap() { return ngayNhap; }
    public void setNgayNhap(LocalDate ngayNhap) { this.ngayNhap = ngayNhap; }
    public String getViTri() { return viTri; }
    public void setViTri(String viTri) { this.viTri = viTri; }
    public String getViTriNhap() { return viTriNhap; }
    public void setViTriNhap(String viTriNhap) { this.viTriNhap = viTriNhap; }
    public Integer getSoLuongNhap() { return soLuongNhap; }
    public void setSoLuongNhap(Integer soLuongNhap) { this.soLuongNhap = soLuongNhap; }
    public Integer getConLai() { return conLai; }
    public void setConLai(Integer conLai) { this.conLai = conLai; }
}
