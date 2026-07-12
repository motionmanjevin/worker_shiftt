package com.workershift.notification.service;

import com.workershift.notification.dto.*;
import com.workershift.notification.entity.Notification;
import com.workershift.notification.entity.PushToken;
import com.workershift.notification.repository.NotificationRepository;
import com.workershift.notification.repository.PushTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final PushTokenRepository pushTokenRepository;

    private UUID getUserId(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        return UUID.fromString(jwt.getSubject());
    }

    @Transactional
    public void sendNotification(SendNotificationRequest request) {
        Notification notification = new Notification();
        notification.setUserId(request.getUserId());
        notification.setTitle(request.getTitle());
        notification.setBody(request.getBody());
        notification.setSentAt(Instant.now());
        notificationRepository.save(notification);

        // TODO: Call Expo push API here
    }

    @Transactional
    public void registerPushToken(RegisterTokenRequest request, Authentication authentication) {
        UUID userId = getUserId(authentication);
        PushToken pushToken = pushTokenRepository.findByUserId(userId)
                .orElse(new PushToken());
        pushToken.setUserId(userId);
        pushToken.setExpoToken(request.getExpoToken());
        pushTokenRepository.save(pushToken);
    }

    public List<NotificationResponse> getUserNotifications(Authentication authentication) {
        UUID userId = getUserId(authentication);
        return notificationRepository.findByUserId(userId).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private NotificationResponse convertToResponse(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getUserId(),
                notification.getTitle(),
                notification.getBody(),
                notification.getSentAt(),
                notification.getRead()
        );
    }
}
