package com.workershift.auth.service;

import com.workershift.auth.dto.*;
import com.workershift.auth.entity.User;
import com.workershift.auth.exception.ResourceNotFoundException;
import com.workershift.auth.repository.UserRepository;
import com.workershift.auth.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Transactional
    public UserResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadCredentialsException("Email already exists");
        }

        User user = new User();
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());

        if (request.getRole() == User.Role.FACTORY_MANAGER) {
            user.setFactoryId(UUID.randomUUID());
        }

        user = userRepository.save(user);
        return convertToResponse(user);
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid credentials");
        }

        String accessToken = jwtUtil.generateAccessToken(user.getId(), user.getRole().name(), user.getFactoryId());
        String refreshToken = jwtUtil.generateRefreshToken(user.getId());

        return new LoginResponse(accessToken, refreshToken, "Bearer");
    }

    public LoginResponse refreshToken(RefreshTokenRequest request) {
        Jwt jwt = jwtUtil.validateToken(request.getRefreshToken());
        String type = jwt.getClaimAsString("type");
        if (!"refresh".equals(type)) {
            throw new BadCredentialsException("Invalid refresh token");
        }

        UUID userId = jwtUtil.getUserIdFromToken(jwt);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String newAccessToken = jwtUtil.generateAccessToken(user.getId(), user.getRole().name(), user.getFactoryId());
        String newRefreshToken = jwtUtil.generateRefreshToken(user.getId());

        return new LoginResponse(newAccessToken, newRefreshToken, "Bearer");
    }

    private UserResponse convertToResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getFactoryId(),
                user.getCreatedAt()
        );
    }
}
