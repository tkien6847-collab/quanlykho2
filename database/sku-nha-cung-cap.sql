-- Chay neu database khong cho Hibernate tu tao bang (ddl-auto=update).
-- MaNCC + MaSku nhan dien duy nhat mat hang cua nha cung cap.
-- MaHH la SKU noi bo cua kho; khong thay doi ma hang hien co.
CREATE TABLE IF NOT EXISTS MA_HANG_NHA_CUNG_CAP (
    Id VARCHAR(150) PRIMARY KEY,
    MaNCC INT NOT NULL,
    MaHH VARCHAR(128) NOT NULL,
    MaSku VARCHAR(128) NOT NULL,
    UNIQUE KEY UK_NCC_SKU (MaNCC, MaSku)
);
