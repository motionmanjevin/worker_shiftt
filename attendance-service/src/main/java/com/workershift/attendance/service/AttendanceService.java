package com.workershift.attendance.service;

import com.workershift.attendance.dto.ClockInRequest;
import com.workershift.attendance.dto.ClockOutRequest;
import com.workershift.attendance.model.Attendance;
import com.workershift.attendance.model.AttendanceStatus;
import com.workershift.attendance.repository.AttendanceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;

    public Attendance clockIn(ClockInRequest request) {
        Attendance attendance = Attendance.builder()
                .workerId(request.getWorkerId())
                .workerEmail(request.getWorkerEmail())
                .shiftId(request.getShiftId())
                .clockInTime(LocalDateTime.now())
                .status(AttendanceStatus.CLOCKED_IN)
                .build();
        return attendanceRepository.save(attendance);
    }

    public Attendance clockOut(ClockOutRequest request) {
        Attendance attendance = attendanceRepository
                .findByWorkerIdAndShiftId(request.getWorkerId(), request.getShiftId())
                .orElseThrow(() -> new RuntimeException("Attendance record not found"));

        attendance.setClockOutTime(LocalDateTime.now());
        attendance.setStatus(AttendanceStatus.CLOCKED_OUT);
        return attendanceRepository.save(attendance);
    }

    public List<Attendance> getAttendanceByWorker(Long workerId) {
        return attendanceRepository.findByWorkerId(workerId);
    }

    public List<Attendance> getAttendanceByShift(Long shiftId) {
        return attendanceRepository.findByShiftId(shiftId);
    }
}

