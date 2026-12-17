package com.qlykho.security;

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
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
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
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/forgot-password").permitAll()
                        .requestMatchers("/api/auth/me/profile").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.GET, "/api/danh-muc/lua-chon").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.GET, "/api/danh-muc").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/danh-muc/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/nha-cung-cap/**")
                        .hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.GET, "/api/phieu-nhap/**", "/api/phieu-xuat/**",
                                "/api/chi-tiet-phieu-nhap/**", "/api/chi-tiet-phieu-xuat/**")
                        .hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.PATCH, "/api/phieu-nhap/*/trang-thai", "/api/phieu-xuat/*/trang-thai")
                        .hasAnyRole("ADMIN", "MANAGER")
                        //chỉ admin mới được gọi post tạo tài khoản ở dưới
                        .requestMatchers(HttpMethod.POST, "/api/tai-khoan").hasRole("ADMIN")
                        .requestMatchers("/api/tai-khoan/**").hasRole("ADMIN")
                        .requestMatchers("/api/nhat-ky", "/api/nhat-ky/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/thong-ke").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers("/api/thong-ke/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/vi-tri-kho", "/api/vi-tri-kho/**").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/vi-tri-kho/day-ke").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/vi-tri-kho/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/vi-tri-kho/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/nhan-vien", "/api/nhan-vien/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/khach-hang/lua-chon").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/khach-hang").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers("/api/nha-cung-cap/**", "/api/khach-hang/**").hasRole("MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/hang-hoa").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/hang-hoa").hasRole("MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/hang-hoa/nhap-excel").hasRole("MANAGER")
                        .requestMatchers(HttpMethod.PUT, "/api/hang-hoa/**").hasRole("MANAGER")
                        .requestMatchers(HttpMethod.PATCH, "/api/hang-hoa/**").hasRole("MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/hang-hoa/**").hasRole("MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/hang-hoa/**").hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/phieu-nhap/**", "/api/phieu-xuat/**").hasRole("EMPLOYEE")
                        .requestMatchers(HttpMethod.PUT, "/api/phieu-nhap/*", "/api/phieu-xuat/*").hasRole("EMPLOYEE")
                        .requestMatchers("/api/phieu-nhap/**", "/api/phieu-xuat/**").denyAll()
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
