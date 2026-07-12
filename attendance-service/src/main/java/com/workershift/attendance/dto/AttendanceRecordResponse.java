package com.workershift.attendance.dto;

import com.workershift.attendance.entity.AttendanceRecord;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceRecordResponse {
    private UUID id;
    private UUID workerId;
    private UUID shiftId;
    private Instant clockInTime;
    private Instant clockOutTime;
    private Double gpsLat;
    private Double gpsLng;
    private AttendanceRecord.Status status;
    private Instant createdAt;
}
