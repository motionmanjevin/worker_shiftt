package com.workershift.attendance.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ClockInRequest {
    @NotNull
    private UUID shiftId;
    private Double gpsLat;
    private Double gpsLng;
}
