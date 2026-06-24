package com.workershift.notification.dto;

import com.workershift.notification.model.NotificationType;
import lombok.Data;

@Data
public class NotificationRequest {
    private Long recipientId;
    private String recipientEmail;
    private String message;
    private NotificationType type;
}
