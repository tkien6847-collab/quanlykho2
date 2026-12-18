package com.qlykho.security;

/**
 * Xác thực JWT từ header Bearer hoặc cookie cho mỗi yêu cầu API.
 * Kiểm tra trạng thái tài khoản, phiên đăng nhập và vai trò trước khi đưa quyền vào SecurityContext.
 * Với cookie, yêu cầu thay đổi dữ liệu phải có header X-Requested-With.
 */

import com.qlykho.entity.TaiKhoan;
import com.qlykho.repository.TaiKhoanRepository;
import com.qlykho.repository.VaiTroRepository;
import com.qlykho.service.JwtService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpMethod;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final TaiKhoanRepository taiKhoanRepository;
    private final VaiTroRepository vaiTroRepository;
    private final AuthCookie authCookie;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            TaiKhoanRepository taiKhoanRepository,
            VaiTroRepository vaiTroRepository,
            AuthCookie authCookie
    ) {
        this.jwtService = jwtService;
        this.taiKhoanRepository = taiKhoanRepository;
        this.vaiTroRepository = vaiTroRepository;
        this.authCookie = authCookie;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return HttpMethod.POST.matches(request.getMethod())
                && ("/api/auth/login".equals(request.getServletPath())
                || "/api/auth/forgot-password".equals(request.getServletPath()));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authorization = request.getHeader("Authorization");
        boolean bearer = authorization != null && authorization.startsWith("Bearer ");
        String token = bearer ? authorization.substring(7) : authCookie.read(request);
        if (token != null) {
            if (!bearer && !HttpMethod.GET.matches(request.getMethod()) && !HttpMethod.HEAD.matches(request.getMethod())
                    && !HttpMethod.OPTIONS.matches(request.getMethod())
                    && !"XMLHttpRequest".equals(request.getHeader("X-Requested-With"))) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN);
                return;
            }
            if (jwtService.isValid(token)) {
                String username = jwtService.extractUsername(token);
                taiKhoanRepository.findByTenDangNhap(username)
                        .filter(TaiKhoan::dangHoatDong)
                        .filter(account -> jwtService.matchesTokenVersion(token, account.getTokenVersion()))
                        .filter(account -> {
                            String path = request.getServletPath();
                            if (account.isCanDoiMatKhau()
                                    && !"/api/auth/me".equals(path)
                                    && !"/api/auth/me/password".equals(path)
                                    && !"/api/auth/logout".equals(path)) {
                                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                                response.setCharacterEncoding("UTF-8");
                                response.setContentType("application/json");
                                try {
                                    response.getWriter().write("{\"message\":\"Vui lòng đổi mật khẩu trước khi tiếp tục.\"}");
                                } catch (IOException exception) {
                                    throw new java.io.UncheckedIOException(exception);
                                }
                                return false;
                            }
                            return true;
                        })
                        .flatMap(account -> vaiTroRepository.findById(account.getMaVaiTro())
                                .filter(role -> AccountRole.fromName(role.getTenVaiTro()) != AccountRole.UNKNOWN)
                                .map(role -> new UsernamePasswordAuthenticationToken(
                                        username,
                                        null,
                                        java.util.List.of(new SimpleGrantedAuthority("ROLE_" + AccountRole.fromName(role.getTenVaiTro()).name()))
                                )))
                        .ifPresent(SecurityContextHolder.getContext()::setAuthentication);
                if (response.isCommitted() || response.getStatus() == HttpServletResponse.SC_FORBIDDEN) return;
            }
        }
        filterChain.doFilter(request, response);
    }

}
