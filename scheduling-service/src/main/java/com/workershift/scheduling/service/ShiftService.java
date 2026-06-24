package com.workershift.scheduling.service;

import com.workershift.scheduling.dto.AssignShiftRequest;
import com.workershift.scheduling.dto.ShiftRequest;
import com.workershift.scheduling.model.Shift;
import com.workershift.scheduling.model.ShiftAssignment;
import com.workershift.scheduling.model.ShiftStatus;
import com.workershift.scheduling.repository.ShiftAssignmentRepository;
import com.workershift.scheduling.repository.ShiftRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ShiftService {

    private final ShiftRepository shiftRepository;
    private final ShiftAssignmentRepository shiftAssignmentRepository;

    public Shift createShift(ShiftRequest request) {
        Shift shift = Shift.builder()
                .title(request.getTitle())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .location(request.getLocation())
                .managerId(request.getManagerId())
                .status(ShiftStatus.SCHEDULED)
                .build();
        return shiftRepository.save(shift);
    }

    public List<Shift> getAllShifts() {
        return shiftRepository.findAll();
    }

    public List<Shift> getShiftsByManager(Long managerId) {
        return shiftRepository.findByManagerId(managerId);
    }

    public ShiftAssignment assignWorker(AssignShiftRequest request) {
        ShiftAssignment assignment = ShiftAssignment.builder()
                .shiftId(request.getShiftId())
                .workerId(request.getWorkerId())
                .workerEmail(request.getWorkerEmail())
                .build();
        return shiftAssignmentRepository.save(assignment);
    }

    public List<ShiftAssignment> getWorkersByShift(Long shiftId) {
        return shiftAssignmentRepository.findByShiftId(shiftId);
    }

    public List<ShiftAssignment> getShiftsByWorker(Long workerId) {
        return shiftAssignmentRepository.findByWorkerId(workerId);
    }
}


