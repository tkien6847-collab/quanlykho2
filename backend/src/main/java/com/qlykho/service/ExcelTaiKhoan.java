package com.qlykho.service;

/**
 * Đọc file .xlsx để nhập tài khoản nhân viên và quản lý.
 * Kiểm tra định dạng file, sheet, tiêu đề và từng ô; từ chối công thức và số điện thoại
 * ở dạng số để không mất số 0 đầu, rồi chuyển các dòng thành yêu cầu tạo tài khoản.
 * Việc kiểm tra trùng và lưu tài khoản thuộc TaiKhoanService.
 */

import com.qlykho.dto.TaoTaiKhoanTheoVaiTroRequest;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@Component
public class ExcelTaiKhoan {
    private static final long MAX_BYTES = 50L * 1024 * 1024;
    private static final List<String> HEADERS = List.of("Họ tên", "Tên đăng nhập", "Email", "Số điện thoại", "Vai trò");

    public List<TaoTaiKhoanTheoVaiTroRequest> read(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_BYTES
                || file.getOriginalFilename() == null || !file.getOriginalFilename().toLowerCase().endsWith(".xlsx")) {
            throw new IllegalArgumentException("Chọn file .xlsx hợp lệ, dung lượng tối đa 50 MB.");
        }
        try (XSSFWorkbook workbook = new XSSFWorkbook(file.getInputStream())) {
            if (workbook.getNumberOfSheets() != 1) throw new IllegalArgumentException("File Excel phải có đúng một sheet.");
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();
            Row header = sheet.getRow(0);
            if (header == null || header.getLastCellNum() != HEADERS.size()) {
                throw new IllegalArgumentException("Dòng đầu phải có đúng 5 cột: " + String.join(", ", HEADERS) + ".");
            }
            for (int col = 0; col < HEADERS.size(); col++) {
                if (!HEADERS.get(col).equals(cell(header, col, formatter))) {
                    throw new IllegalArgumentException("Cột " + (col + 1) + " phải là '" + HEADERS.get(col) + "'.");
                }
            }
            List<TaoTaiKhoanTheoVaiTroRequest> accounts = new ArrayList<>();
            for (int index = 1; index <= sheet.getLastRowNum(); index++) {
                Row row = sheet.getRow(index);
                if (row == null) continue;
                boolean blank = true;
                for (int col = 0; col < HEADERS.size(); col++) blank &= cell(row, col, formatter).isBlank();
                if (blank) continue;
                if (row.getLastCellNum() > HEADERS.size()) {
                    throw new IllegalArgumentException("Dòng " + (index + 1) + " có cột ngoài mẫu.");
                }
                Cell phone = row.getCell(3);
                if (phone != null && phone.getCellType() == CellType.NUMERIC) {
                    throw new IllegalArgumentException("Dòng " + (index + 1) + ": Số điện thoại phải được định dạng Text để giữ số 0 đầu.");
                }
                accounts.add(new TaoTaiKhoanTheoVaiTroRequest(
                        cell(row, 0, formatter), cell(row, 1, formatter), cell(row, 2, formatter),
                        cell(row, 3, formatter), cell(row, 4, formatter)));
            }
            if (accounts.isEmpty()) throw new IllegalArgumentException("File Excel không có tài khoản nào.");
            return accounts;
        } catch (IOException | RuntimeException exception) {
            if (exception instanceof IllegalArgumentException) throw (IllegalArgumentException) exception;
            throw new IllegalArgumentException("Không đọc được file .xlsx. Kiểm tra file và thử lại.", exception);
        }
    }

    private String cell(Row row, int column, DataFormatter formatter) {
        Cell cell = row.getCell(column);
        if (cell == null) return "";
        if (cell.getCellType() == CellType.FORMULA) {
            throw new IllegalArgumentException("File Excel không được chứa công thức.");
        }
        return formatter.formatCellValue(cell).strip();
    }
}
