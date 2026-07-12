package com.workershift.scheduling.dto;

import com.workershift.scheduling.entity.SwapRequest;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateSwapRequestStatus {
    @NotNull
    private SwapRequest.Status status;
}
