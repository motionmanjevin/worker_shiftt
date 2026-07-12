package com.workershift.notification.controller;

import com.workershift.notification.dto.*;
import com.workershift.notification.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @PostMapping("/send")
    public ResponseEntity<Void> sendNotification(@Valid @RequestBody SendNotificationRequest request) {
        notificationService.sendNotification(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{userId}")
    public ResponseEntity<List<NotificationResponse>> getUserNotifications(Authentication authentication) {
        return ResponseEntity.ok(notificationService.getUserNotifications(authentication));
    }

    @PostMapping("/register-token")
    public ResponseEntity<Void> registerPushToken(@Valid @RequestBody RegisterTokenRequest request, Authentication authentication) {
        notificationService.registerPushToken(request, authentication);
        return ResponseEntity.noContent().build();
    }
}
