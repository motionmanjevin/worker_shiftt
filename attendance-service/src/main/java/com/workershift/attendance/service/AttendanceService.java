package com.workershift.attendance.service;

import com.workershift.attendance.dto.*;
import com.workershift.attendance.entity.AttendanceRecord;
import com.workershift.attendance.exception.ResourceNotFoundException;
import com.workershift.attendance.repository.AttendanceRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRecordRepository attendanceRecordRepository;

    private UUID getUserId(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        return UUID.fromString(jwt.getSubject());
    }

    public String generateQrPayload(UUID shiftId) {
        return "shift:" + shiftId + ":" + Instant.now().getEpochSecond();
    }

    @Transactional
    public AttendanceRecordResponse clockIn(ClockInRequest request, Authentication authentication) {
        UUID workerId = getUserId(authentication);

        AttendanceRecord record = attendanceRecordRepository.findByWorkerIdAndShiftId(workerId, request.getShiftId())
                .orElse(new AttendanceRecord());

        record.setWorkerId(workerId);
        record.setShiftId(request.getShiftId());
        record.setClockInTime(Instant.now());
        record.setGpsLat(request.getGpsLat());
        record.setGpsLng(request.getGpsLng());
        record.setStatus(AttendanceRecord.Status.CLOCKED_IN);

        record = attendanceRecordRepository.save(record);
        return convertToResponse(record);
    }

    @Transactional
    public AttendanceRecordResponse clockOut(ClockOutRequest request, Authentication authentication) {
        UUID workerId = getUserId(authentication);

        AttendanceRecord record = attendanceRecordRepository.findByWorkerIdAndShiftId(workerId, request.getShiftId())
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found"));

        record.setClockOutTime(Instant.now());
        record.setStatus(AttendanceRecord.Status.CLOCKED_OUT);

        record = attendanceRecordRepository.save(record);
        return convertToResponse(record);
    }

    public List<AttendanceRecordResponse> getAttendanceByShift(UUID shiftId) {
        return attendanceRecordRepository.findByShiftId(shiftId).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceRecordResponse> getAttendanceByWorker(UUID workerId) {
        return attendanceRecordRepository.findByWorkerId(workerId).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private AttendanceRecordResponse convertToResponse(AttendanceRecord record) {
        return new AttendanceRecordResponse(
                record.getId(),
                record.getWorkerId(),
                record.getShiftId(),
                record.getClockInTime(),
                record.getClockOutTime(),
                record.getGpsLat(),
                record.getGpsLng(),
                record.getStatus(),
                record.getCreatedAt()
        );
    }
}
