package com.workershift.scheduling.controller;

import com.workershift.scheduling.dto.*;
import com.workershift.scheduling.service.ShiftService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;

    @PostMapping
    public ResponseEntity<ShiftResponse> createShift(@Valid @RequestBody CreateShiftRequest request, Authentication authentication) {
        return ResponseEntity.ok(shiftService.createShift(request, authentication));
    }

    @GetMapping
    public ResponseEntity<List<ShiftResponse>> getAllShifts(Authentication authentication) {
        return ResponseEntity.ok(shiftService.getAllShifts(authentication));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ShiftResponse> getShiftById(@PathVariable UUID id, Authentication authentication) {
        return ResponseEntity.ok(shiftService.getShiftById(id, authentication));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ShiftResponse> updateShift(@PathVariable UUID id, @Valid @RequestBody UpdateShiftRequest request, Authentication authentication) {
        return ResponseEntity.ok(shiftService.updateShift(id, request, authentication));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteShift(@PathVariable UUID id, Authentication authentication) {
        shiftService.deleteShift(id, authentication);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<Void> assignWorkers(@PathVariable UUID id, @Valid @RequestBody AssignWorkersRequest request, Authentication authentication) {
        shiftService.assignWorkers(id, request, authentication);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/swap-requests")
    public ResponseEntity<SwapRequestResponse> createSwapRequest(@Valid @RequestBody CreateSwapRequest request, Authentication authentication) {
        return ResponseEntity.ok(shiftService.createSwapRequest(request, authentication));
    }

    @GetMapping("/swap-requests")
    public ResponseEntity<List<SwapRequestResponse>> getAllSwapRequests(Authentication authentication) {
        return ResponseEntity.ok(shiftService.getAllSwapRequests(authentication));
    }

    @PutMapping("/swap-requests/{id}/approve")
    public ResponseEntity<SwapRequestResponse> updateSwapRequestStatus(@PathVariable UUID id, @Valid @RequestBody UpdateSwapRequestStatus request, Authentication authentication) {
        return ResponseEntity.ok(shiftService.updateSwapRequestStatus(id, request, authentication));
    }
}
