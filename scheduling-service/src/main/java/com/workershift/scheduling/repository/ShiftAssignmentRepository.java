package com.workershift.scheduling.repository;

import com.workershift.scheduling.entity.ShiftAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ShiftAssignmentRepository extends JpaRepository<ShiftAssignment, UUID> {
    List<ShiftAssignment> findByShiftId(UUID shiftId);
    void deleteByShiftIdAndWorkerId(UUID shiftId, UUID workerId);
}
