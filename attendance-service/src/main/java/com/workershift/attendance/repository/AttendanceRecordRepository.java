package com.workershift.attendance.repository;

import com.workershift.attendance.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, UUID> {
    List<AttendanceRecord> findByShiftId(UUID shiftId);
    List<AttendanceRecord> findByWorkerId(UUID workerId);
    Optional<AttendanceRecord> findByWorkerIdAndShiftId(UUID workerId, UUID shiftId);
}
