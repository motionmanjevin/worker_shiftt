package com.workershift.auth.util;

import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Component
public class JwtUtil {

    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;

    @Value("${jwt.access-token-expiration-seconds:3600}")
    private long accessTokenExpirationSeconds;

    @Value("${jwt.refresh-token-expiration-seconds:86400}")
    private long refreshTokenExpirationSeconds;

    public JwtUtil(RSAPublicKey publicKey, RSAPrivateKey privateKey) {
        JWK jwk = new RSAKey.Builder(publicKey).privateKey(privateKey).build();
        JWKSource<SecurityContext> jwkSource = new ImmutableJWKSet<>(new JWKSet(jwk));
        this.jwtEncoder = new NimbusJwtEncoder(jwkSource);
        this.jwtDecoder = NimbusJwtDecoder.withPublicKey(publicKey).build();
    }

    public String generateAccessToken(UUID userId, String role, UUID factoryId) {
        Instant now = Instant.now();
        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(() -> "RS256").build(),
                JwtClaimsSet.builder()
                        .issuer("workershift")
                        .subject(userId.toString())
                        .issuedAt(now)
                        .expiresAt(now.plus(accessTokenExpirationSeconds, ChronoUnit.SECONDS))
                        .claim("role", role)
                        .claim("factoryId", factoryId != null ? factoryId.toString() : null)
                        .build()
        )).getTokenValue();
    }

    public String generateRefreshToken(UUID userId) {
        Instant now = Instant.now();
        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(() -> "RS256").build(),
                JwtClaimsSet.builder()
                        .issuer("workershift")
                        .subject(userId.toString())
                        .issuedAt(now)
                        .expiresAt(now.plus(refreshTokenExpirationSeconds, ChronoUnit.SECONDS))
                        .claim("type", "refresh")
                        .build()
        )).getTokenValue();
    }

    public Jwt validateToken(String token) {
        return jwtDecoder.decode(token);
    }

    public UUID getUserIdFromToken(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }

    public String getRoleFromToken(Jwt jwt) {
        return jwt.getClaimAsString("role");
    }

    public UUID getFactoryIdFromToken(Jwt jwt) {
        String factoryIdStr = jwt.getClaimAsString("factoryId");
        return factoryIdStr != null ? UUID.fromString(factoryIdStr) : null;
    }
}
