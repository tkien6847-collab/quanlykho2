package com.qlykho.security;

/**
 * Cấu hình chuỗi lọc bảo mật, CORS, phiên đăng nhập và xử lý lỗi xác thực.
 * Các requestMatchers bên dưới quyết định vai trò nào được gọi từng nhóm API;
 * quy tắc được xét theo thứ tự từ trên xuống.
 */

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter
    ) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) ->
                                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED))
                        .accessDeniedHandler((request, response, exception) ->
                                response.setStatus(HttpServletResponse.SC_FORBIDDEN)))
                .authorizeHttpRequests(authorize -> authorize
                        // Cho phép Spring xử lý trang lỗi mà không yêu cầu đăng nhập.
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        // Cho phép mọi người tải trang và các tài nguyên tĩnh.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/",
                                "/index.html",
                                "/favicon.ico",
                                "/assets/**",
                                "/css/**",
                                "/js/**",
                                "/images/**",
                                "/fonts/**",
                                "/webjars/**"
                        ).permitAll()
                        // Cho phép đăng nhập và yêu cầu khôi phục mật khẩu.
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/forgot-password").permitAll()
                        // Mọi vai trò đã đăng nhập được xem và sửa hồ sơ cá nhân.
                        .requestMatchers("/api/auth/me/profile").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Mọi vai trò được lấy danh mục cho ô chọn.
                        .requestMatchers(HttpMethod.GET, "/api/danh-muc/lua-chon").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Quản trị viên và quản lý được xem danh sách danh mục.
                        .requestMatchers(HttpMethod.GET, "/api/danh-muc").hasAnyRole("ADMIN", "MANAGER")
                        // Quản trị viên và quản lý được thao tác trên danh mục.
                        .requestMatchers("/api/danh-muc/**").hasAnyRole("ADMIN", "MANAGER")
                        // Mọi vai trò được xem thông tin nhà cung cấp.
                        .requestMatchers(HttpMethod.GET, "/api/nha-cung-cap/**")
                        .hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Mọi vai trò được xem phiếu nhập, phiếu xuất và chi tiết phiếu.
                        .requestMatchers(HttpMethod.GET, "/api/phieu-nhap/**", "/api/phieu-xuat/**",
                                "/api/chi-tiet-phieu-nhap/**", "/api/chi-tiet-phieu-xuat/**")
                        .hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Quản trị viên và quản lý được duyệt hoặc đổi trạng thái phiếu.
                        .requestMatchers(HttpMethod.PATCH, "/api/phieu-nhap/*/trang-thai", "/api/phieu-xuat/*/trang-thai")
                        .hasAnyRole("ADMIN", "MANAGER")
                        // Chỉ quản trị viên được tạo tài khoản tại API gốc.
                        .requestMatchers(HttpMethod.POST, "/api/tai-khoan").hasRole("ADMIN")
                        // Chỉ quản trị viên được quản lý tài khoản và vai trò.
                        .requestMatchers("/api/tai-khoan/**").hasRole("ADMIN")
                        // Chỉ quản trị viên được xem nhật ký thao tác.
                        .requestMatchers("/api/nhat-ky", "/api/nhat-ky/**").hasRole("ADMIN")
                        // Mọi vai trò được xem thống kê tổng quan.
                        .requestMatchers(HttpMethod.GET, "/api/thong-ke").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Quản trị viên và quản lý được xem thống kê chi tiết.
                        .requestMatchers("/api/thong-ke/**").hasAnyRole("ADMIN", "MANAGER")
                        // Mọi vai trò được xem vị trí kho và dãy kệ.
                        .requestMatchers(HttpMethod.GET, "/api/vi-tri-kho", "/api/vi-tri-kho/**").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Chỉ quản lý được thêm dãy kệ.
                        .requestMatchers(HttpMethod.POST, "/api/vi-tri-kho/day-ke").hasRole("MANAGER")
                        // Chỉ quản lý được xóa dãy kệ hoặc vị trí kho.
                        .requestMatchers(HttpMethod.DELETE, "/api/vi-tri-kho/**").hasRole("MANAGER")
                        // Chỉ quản lý được sửa kệ và di chuyển hàng giữa các vị trí.
                        .requestMatchers("/api/vi-tri-kho/**").hasRole("MANAGER")
                        // Chỉ quản trị viên được quản lý nhân viên.
                        .requestMatchers("/api/nhan-vien", "/api/nhan-vien/**").hasRole("ADMIN")
                        // Mọi vai trò được lấy khách hàng cho ô chọn.
                        .requestMatchers(HttpMethod.GET, "/api/khach-hang/lua-chon").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Mọi vai trò được tạo khách hàng.
                        .requestMatchers(HttpMethod.POST, "/api/khach-hang").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Chỉ quản lý được thay đổi nhà cung cấp hoặc khách hàng.
                        .requestMatchers("/api/nha-cung-cap/**", "/api/khach-hang/**").hasRole("MANAGER")
                        // Mọi vai trò được xem danh sách hàng hóa.
                        .requestMatchers(HttpMethod.GET, "/api/hang-hoa").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Chỉ quản lý được thêm hàng hóa, gồm cả yêu cầu có ảnh.
                        .requestMatchers(HttpMethod.POST, "/api/hang-hoa").hasRole("MANAGER")
                        // Chỉ quản lý được nhập hàng hóa từ Excel.
                        .requestMatchers(HttpMethod.POST, "/api/hang-hoa/nhap-excel").hasRole("MANAGER")
                        // Chỉ quản lý được sửa thông tin hàng hóa.
                        .requestMatchers(HttpMethod.PUT, "/api/hang-hoa/**").hasRole("MANAGER")
                        // Chỉ quản lý được đổi trạng thái hàng hóa.
                        .requestMatchers(HttpMethod.PATCH, "/api/hang-hoa/**").hasRole("MANAGER")
                        // Chỉ quản lý được xóa hàng hóa.
                        .requestMatchers(HttpMethod.DELETE, "/api/hang-hoa/**").hasRole("MANAGER")
                        // Mọi vai trò được xem, tra cứu hàng hóa và tải mẫu Excel.
                        .requestMatchers(HttpMethod.GET, "/api/hang-hoa/**").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        // Chỉ nhân viên được tạo và gửi duyệt phiếu.
                        .requestMatchers(HttpMethod.POST, "/api/phieu-nhap/**", "/api/phieu-xuat/**").hasRole("EMPLOYEE")
                        // Chỉ nhân viên được sửa phiếu nháp.
                        .requestMatchers(HttpMethod.PUT, "/api/phieu-nhap/*", "/api/phieu-xuat/*").hasRole("EMPLOYEE")
                        // Từ chối các thao tác phiếu chưa được cấp quyền ở trên.
                        .requestMatchers("/api/phieu-nhap/**", "/api/phieu-xuat/**").denyAll()
                        // Các API còn lại yêu cầu đăng nhập.
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public BCryptPasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origin:https://numeral-tricolor-batch.ngrok-free.dev}") String allowedOrigin
    ) {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(allowedOrigin));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
