package com.workershift.scheduling.dto;

import com.workershift.scheduling.entity.SwapRequest;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SwapRequestResponse {
    private UUID id;
    private UUID requestedShiftId;
    private UUID requesterWorkerId;
    private UUID targetShiftId;
    private UUID targetWorkerId;
    private String reason;
    private SwapRequest.Status status;
    private Instant createdAt;
}
