package com.workershift.scheduling.repository;

import com.workershift.scheduling.model.ShiftAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShiftAssignmentRepository extends JpaRepository<ShiftAssignment, Long> {
    List<ShiftAssignment> findByShiftId(Long shiftId);
    List<ShiftAssignment> findByWorkerId(Long workerId);
}

