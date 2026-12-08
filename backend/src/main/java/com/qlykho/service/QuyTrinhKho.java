package com.qlykho.service;

import com.qlykho.entity.KhachHang;
import com.qlykho.entity.NhaCungCap;
import com.qlykho.repository.KhachHangRepository;
import com.qlykho.repository.NhaCungCapRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Set;

@Component
class QuyTrinhKho {
    static final String TAM = "Tạm", DANG_LAY = "Đang lấy hàng", CHO = "Chờ duyệt",
            TRA = "Trả lại", DUYET = "Đã duyệt", DA_HUY = "Đã hủy";
    static final String NCC = "Nhà cung cấp", KH_TRA = "Khách trả", CHUYEN = "Chuyển kho",
            BAN = "Xuất bán", TRA_NCC = "Trả nhà cung cấp", HUY = "Xuất hủy";
    static final String DAT = "Đạt", LOI = "Lỗi", HONG = "Hư hỏng";
    static final ZoneId MUI_GIO = ZoneId.of("Asia/Ho_Chi_Minh");

    private final NhaCungCapRepository suppliers;
    private final KhachHangRepository customers;

    QuyTrinhKho(NhaCungCapRepository suppliers, KhachHangRepository customers) {
        this.suppliers = suppliers;
        this.customers = customers;
    }

    void validateHeader(boolean inbound, String kind, Integer supplier, Integer customer, String warehouse,
                        LocalDate date, String note) {
        require(date != null && (note == null || note.length() <= 200), "Kiểm tra ngày và ghi chú trên phiếu.");
        require((inbound ? Set.of(NCC, KH_TRA, CHUYEN) : Set.of(BAN, TRA_NCC, CHUYEN, HUY)).contains(kind),
                "Loại nghiệp vụ không hợp lệ.");
        if (NCC.equals(kind) || TRA_NCC.equals(kind)) {
            require(supplier != null && suppliers.findById(supplier)
                    .filter(s -> NhaCungCap.HOAT_DONG.equals(s.getTrangThai())).isPresent(),
                    "Vui lòng chọn nhà cung cấp đang hoạt động.");
        }
        if (BAN.equals(kind) || KH_TRA.equals(kind)) {
            require(customer != null && customers.findById(customer)
                    .filter(c -> KhachHang.HOAT_DONG.equals(c.getTrangThai())).isPresent(),
                    "Vui lòng chọn khách hàng đang hoạt động.");
        }
        if (CHUYEN.equals(kind)) requireText(warehouse, 100, "Vui lòng nhập kho đối ứng (tối đa 100 ký tự).");
    }

    static void validateLine(String product, Integer quantity, BigDecimal price) {
        require(product != null && quantity != null && quantity > 0 && price != null &&
                price.signum() >= 0 && price.stripTrailingZeros().scale() <= 0,
                "Mỗi dòng cần mã hàng, số lượng nguyên dương và đơn giá nguyên không âm.");
    }

    static String reason(String reason) {
        if (reason == null || reason.isBlank()) return null;
        require(reason.strip().length() <= 200, "Lý do từ chối không được vượt quá 200 ký tự.");
        return reason.strip();
    }

    static void requireText(String value, int limit, String message) {
        require(value != null && !value.isBlank() && value.strip().length() <= limit, message);
    }

    static void require(boolean condition, String message) {
        if (!condition) throw new IllegalArgumentException(message);
    }
}
