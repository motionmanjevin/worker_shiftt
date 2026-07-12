package com.workershift.scheduling.service;

import com.workershift.scheduling.dto.*;
import com.workershift.scheduling.entity.Shift;
import com.workershift.scheduling.entity.ShiftAssignment;
import com.workershift.scheduling.entity.SwapRequest;
import com.workershift.scheduling.exception.ResourceNotFoundException;
import com.workershift.scheduling.repository.ShiftAssignmentRepository;
import com.workershift.scheduling.repository.ShiftRepository;
import com.workershift.scheduling.repository.SwapRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ShiftService {

    private final ShiftRepository shiftRepository;
    private final ShiftAssignmentRepository shiftAssignmentRepository;
    private final SwapRequestRepository swapRequestRepository;

    private UUID getFactoryId(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        return UUID.fromString(jwt.getClaimAsString("factoryId"));
    }

    private UUID getUserId(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        return UUID.fromString(jwt.getSubject());
    }

    @Transactional
    public ShiftResponse createShift(CreateShiftRequest request, Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);

        Shift shift = new Shift();
        shift.setName(request.getName());
        shift.setStartTime(request.getStartTime());
        shift.setEndTime(request.getEndTime());
        shift.setFactoryId(factoryId);

        shift = shiftRepository.save(shift);
        return convertToShiftResponse(shift);
    }

    public List<ShiftResponse> getAllShifts(Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        return shiftRepository.findByFactoryId(factoryId).stream()
                .map(this::convertToShiftResponse)
                .collect(Collectors.toList());
    }

    public ShiftResponse getShiftById(UUID id, Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        Shift shift = shiftRepository.findById(id)
                .filter(s -> s.getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Shift not found"));
        return convertToShiftResponse(shift);
    }

    @Transactional
    public ShiftResponse updateShift(UUID id, UpdateShiftRequest request, Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        Shift shift = shiftRepository.findById(id)
                .filter(s -> s.getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Shift not found"));

        shift.setName(request.getName());
        shift.setStartTime(request.getStartTime());
        shift.setEndTime(request.getEndTime());

        shift = shiftRepository.save(shift);
        return convertToShiftResponse(shift);
    }

    @Transactional
    public void deleteShift(UUID id, Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        Shift shift = shiftRepository.findById(id)
                .filter(s -> s.getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Shift not found"));
        shiftRepository.delete(shift);
    }

    @Transactional
    public void assignWorkers(UUID shiftId, AssignWorkersRequest request, Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        Shift shift = shiftRepository.findById(shiftId)
                .filter(s -> s.getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Shift not found"));

        List<ShiftAssignment> existingAssignments = shiftAssignmentRepository.findByShiftId(shiftId);
        shiftAssignmentRepository.deleteAll(existingAssignments);

        for (UUID workerId : request.getWorkerIds()) {
            ShiftAssignment assignment = new ShiftAssignment();
            assignment.setShift(shift);
            assignment.setWorkerId(workerId);
            shiftAssignmentRepository.save(assignment);
        }
    }

    @Transactional
    public SwapRequestResponse createSwapRequest(CreateSwapRequest request, Authentication authentication) {
        UUID requesterWorkerId = getUserId(authentication);
        UUID factoryId = getFactoryId(authentication);

        Shift requestedShift = shiftRepository.findById(request.getRequestedShiftId())
                .filter(s -> s.getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Requested shift not found"));

        Shift targetShift = shiftRepository.findById(request.getTargetShiftId())
                .filter(s -> s.getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Target shift not found"));

        SwapRequest swapRequest = new SwapRequest();
        swapRequest.setRequestedShift(requestedShift);
        swapRequest.setRequesterWorkerId(requesterWorkerId);
        swapRequest.setTargetShift(targetShift);
        swapRequest.setTargetWorkerId(request.getTargetWorkerId());
        swapRequest.setReason(request.getReason());
        swapRequest.setStatus(SwapRequest.Status.PENDING);

        swapRequest = swapRequestRepository.save(swapRequest);
        return convertToSwapRequestResponse(swapRequest);
    }

    public List<SwapRequestResponse> getAllSwapRequests(Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        return swapRequestRepository.findByRequestedShiftFactoryId(factoryId).stream()
                .map(this::convertToSwapRequestResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public SwapRequestResponse updateSwapRequestStatus(UUID id, UpdateSwapRequestStatus request, Authentication authentication) {
        UUID factoryId = getFactoryId(authentication);
        SwapRequest swapRequest = swapRequestRepository.findById(id)
                .filter(sr -> sr.getRequestedShift().getFactoryId().equals(factoryId))
                .orElseThrow(() -> new ResourceNotFoundException("Swap request not found"));

        swapRequest.setStatus(request.getStatus());
        swapRequest = swapRequestRepository.save(swapRequest);
        return convertToSwapRequestResponse(swapRequest);
    }

    private ShiftResponse convertToShiftResponse(Shift shift) {
        List<UUID> workerIds = shiftAssignmentRepository.findByShiftId(shift.getId()).stream()
                .map(ShiftAssignment::getWorkerId)
                .collect(Collectors.toList());

        return new ShiftResponse(
                shift.getId(),
                shift.getName(),
                shift.getStartTime(),
                shift.getEndTime(),
                shift.getFactoryId(),
                shift.getCreatedAt(),
                workerIds
        );
    }

    private SwapRequestResponse convertToSwapRequestResponse(SwapRequest swapRequest) {
        return new SwapRequestResponse(
                swapRequest.getId(),
                swapRequest.getRequestedShift().getId(),
                swapRequest.getRequesterWorkerId(),
                swapRequest.getTargetShift().getId(),
                swapRequest.getTargetWorkerId(),
                swapRequest.getReason(),
                swapRequest.getStatus(),
                swapRequest.getCreatedAt()
        );
    }
}
