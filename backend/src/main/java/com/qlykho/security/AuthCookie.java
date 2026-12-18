package com.qlykho.security;

/**
 * Đọc, tạo và xóa cookie chứa JWT đăng nhập.
 * Cấu hình HttpOnly, SameSite, Secure và thời hạn cookie cho phản hồi HTTP.
 */

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class AuthCookie {
    public static final String NAME = "accessToken";
    private final String sameSite;

    public AuthCookie(@Value("${app.jwt.cookie.same-site:Lax}") String sameSite) {
        this.sameSite = sameSite;
    }

    public String read(HttpServletRequest request) {
        if (request.getCookies() == null) return null;
        for (Cookie cookie : request.getCookies()) {
            if (NAME.equals(cookie.getName())) return cookie.getValue();
        }
        return null;
    }

    public String set(String token, HttpServletRequest request) {
        return cookie(token, Duration.ofHours(8), request);
    }

    public String clear(HttpServletRequest request) {
        return cookie("", Duration.ZERO, request);
    }

    private String cookie(String value, Duration maxAge, HttpServletRequest request) {
        boolean secure = request.isSecure() || "https".equalsIgnoreCase(request.getHeader("X-Forwarded-Proto"));
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path("/")
                .maxAge(maxAge)
                .build().toString();
    }
}
