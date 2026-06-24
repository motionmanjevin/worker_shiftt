package com.workershift.attendance.repository;

import com.workershift.attendance.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByWorkerId(Long workerId);
    List<Attendance> findByShiftId(Long shiftId);
    Optional<Attendance> findByWorkerIdAndShiftId(Long workerId, Long shiftId);
}
