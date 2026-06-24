package com.workershift.attendance.dto;

import lombok.Data;

@Data
public class ClockInRequest {
    private Long workerId;
    private String workerEmail;
    private Long shiftId;
}


