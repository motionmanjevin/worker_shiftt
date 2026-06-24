package com.workershift.scheduling.dto;

import lombok.Data;

@Data
public class AssignShiftRequest {
    private Long shiftId;
    private Long workerId;
    private String workerEmail;
}
