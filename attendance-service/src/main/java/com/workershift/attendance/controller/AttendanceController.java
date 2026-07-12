package com.workershift.attendance.controller;

import com.workershift.attendance.dto.*;
import com.workershift.attendance.service.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    @GetMapping("/qr/{shiftId}")
    public ResponseEntity<String> generateQrCode(@PathVariable UUID shiftId) {
        return ResponseEntity.ok(attendanceService.generateQrPayload(shiftId));
    }

    @PostMapping("/clock-in")
    public ResponseEntity<AttendanceRecordResponse> clockIn(@Valid @RequestBody ClockInRequest request, Authentication authentication) {
        return ResponseEntity.ok(attendanceService.clockIn(request, authentication));
    }

    @PostMapping("/clock-out")
    public ResponseEntity<AttendanceRecordResponse> clockOut(@Valid @RequestBody ClockOutRequest request, Authentication authentication) {
        return ResponseEntity.ok(attendanceService.clockOut(request, authentication));
    }

    @GetMapping("/shift/{shiftId}")
    public ResponseEntity<List<AttendanceRecordResponse>> getAttendanceByShift(@PathVariable UUID shiftId) {
        return ResponseEntity.ok(attendanceService.getAttendanceByShift(shiftId));
    }

    @GetMapping("/worker/{workerId}")
    public ResponseEntity<List<AttendanceRecordResponse>> getAttendanceByWorker(@PathVariable UUID workerId) {
        return ResponseEntity.ok(attendanceService.getAttendanceByWorker(workerId));
    }
}
