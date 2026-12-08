package com.qlykho.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

final class MaHangHoa {
    private static final Pattern LETTERS = Pattern.compile("\\p{L}+");
    private static final Pattern SKU = Pattern.compile("[\\p{L}\\p{N}_-]{1,128}");

    private MaHangHoa() {}

    static String resolve(String supplied, String category, String name) {
        String code;
        if (supplied == null || supplied.isBlank()) {
            String group = initials(category);
            String item = initials(name);
            if (group.isEmpty()) {
                throw new IllegalArgumentException("Tên danh mục không có chữ cái để tự sinh mã. Vui lòng nhập mã hàng hóa.");
            }
            if (item.isEmpty()) {
                throw new IllegalArgumentException("Tên hàng hóa không có chữ cái để tự sinh mã. Vui lòng nhập mã hàng hóa.");
            }
            code = group + "-" + item;
        } else {
            code = Normalizer.normalize(supplied.strip(), Normalizer.Form.NFC);
        }
        if (!SKU.matcher(code).matches()) {
            throw new IllegalArgumentException("Mã hàng hóa tối đa 128 ký tự, gồm chữ cái, chữ số, dấu gạch ngang hoặc gạch dưới.");
        }
        return code;
    }

    private static String initials(String text) {
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFC);
        return LETTERS.matcher(normalized).results()
                .map(match -> new String(Character.toChars(match.group().codePointAt(0))))
                .collect(Collectors.joining()).toUpperCase(Locale.ROOT);
    }
}
