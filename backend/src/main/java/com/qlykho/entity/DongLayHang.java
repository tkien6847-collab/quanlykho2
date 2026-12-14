package com.qlykho.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "DONGLAYHANG", indexes = @Index(columnList = "maPX"))
public class DongLayHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private Integer maPX;

    @Column
    private Long tonLoId;

    @Column(name = "MaHH", columnDefinition = "varchar(128) character set utf8mb4 collate utf8mb4_bin")
    private String maHH;

    @Column(length = 60)
    private String maLo;

    @Column
    private LocalDate hanSuDung;
    private LocalDate ngaySanXuat;

    @Column(length = 20)
    private String tinhTrang;

    @Column(length = 50)
    private String viTri;

    @Column(length = 30)
    private String khuVuc;

    @Column(length = 20)
    private String maKe;

    @Column
    private Integer tang;

    @Column
    private Integer viTriO;

    @Column
    private Integer canLay;

    @Column
    private Integer thucLay;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Integer getMaPX() { return maPX; }
    public void setMaPX(Integer maPX) { this.maPX = maPX; }
    public Long getTonLoId() { return tonLoId; }
    public void setTonLoId(Long tonLoId) { this.tonLoId = tonLoId; }
    public String getMaHH() { return maHH; }
    public void setMaHH(String maHH) { this.maHH = maHH; }
    public String getMaLo() { return maLo; }
    public void setMaLo(String maLo) { this.maLo = maLo; }
    public LocalDate getHanSuDung() { return hanSuDung; }
    public void setHanSuDung(LocalDate hanSuDung) { this.hanSuDung = hanSuDung; }
    public LocalDate getNgaySanXuat() { return ngaySanXuat; }
    public void setNgaySanXuat(LocalDate ngaySanXuat) { this.ngaySanXuat = ngaySanXuat; }
    public String getTinhTrang() { return tinhTrang; }
    public void setTinhTrang(String tinhTrang) { this.tinhTrang = tinhTrang; }
    public String getViTri() { return viTri; }
    public void setViTri(String viTri) { this.viTri = viTri; }
    public String getKhuVuc() { return khuVuc; }
    public void setKhuVuc(String khuVuc) { this.khuVuc = khuVuc; }
    public String getMaKe() { return maKe; }
    public void setMaKe(String maKe) { this.maKe = maKe; }
    public Integer getTang() { return tang; }
    public void setTang(Integer tang) { this.tang = tang; }
    public Integer getViTriO() { return viTriO; }
    public void setViTriO(Integer viTriO) { this.viTriO = viTriO; }
    public Integer getCanLay() { return canLay; }
    public void setCanLay(Integer canLay) { this.canLay = canLay; }
    public Integer getThucLay() { return thucLay; }
    public void setThucLay(Integer thucLay) { this.thucLay = thucLay; }
}
