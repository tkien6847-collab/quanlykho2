package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class ChiTietPhieuXuatId implements Serializable {
    @Column(name = "MaPX")
    private Integer maPX;

    @Column(name = "MaHH", columnDefinition = "varchar(128) character set utf8mb4 collate utf8mb4_bin")
    private String maHH;

    public ChiTietPhieuXuatId() {
    }

    public ChiTietPhieuXuatId(Integer maPX, String maHH) {
        this.maPX = maPX;
        this.maHH = maHH;
    }

    public Integer getMaPX() { return maPX; }
    public void setMaPX(Integer maPX) { this.maPX = maPX; }
    public String getMaHH() { return maHH; }
    public void setMaHH(String maHH) { this.maHH = maHH; }

    @Override
    public boolean equals(Object object) {
        if (this == object) return true;
        if (!(object instanceof ChiTietPhieuXuatId that)) return false;
        return Objects.equals(maPX, that.maPX) && Objects.equals(maHH, that.maHH);
    }

    @Override
    public int hashCode() {
        return Objects.hash(maPX, maHH);
    }
}
