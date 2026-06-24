package com.workershift.scheduling.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ShiftRequest {
    private String title;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String location;
    private Long managerId;
}
