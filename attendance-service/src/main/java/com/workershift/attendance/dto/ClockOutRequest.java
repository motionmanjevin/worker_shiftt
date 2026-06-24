package com.workershift.attendance.dto;

import lombok.Data;

@Data
public class ClockOutRequest {
    private Long workerId;
    private Long shiftId;
}

