package com.workershift.scheduling.controller;

import com.workershift.scheduling.dto.AssignShiftRequest;
import com.workershift.scheduling.dto.ShiftRequest;
import com.workershift.scheduling.model.Shift;
import com.workershift.scheduling.model.ShiftAssignment;
import com.workershift.scheduling.service.ShiftService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/shifts")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ShiftController {

    private final ShiftService shiftService;

    @PostMapping("/create")
    public ResponseEntity<Shift> createShift(@RequestBody ShiftRequest request) {
        return ResponseEntity.ok(shiftService.createShift(request));
    }

    @GetMapping("/all")
    public ResponseEntity<List<Shift>> getAllShifts() {
        return ResponseEntity.ok(shiftService.getAllShifts());
    }

    @GetMapping("/manager/{managerId}")
    public ResponseEntity<List<Shift>> getShiftsByManager(@PathVariable Long managerId) {
        return ResponseEntity.ok(shiftService.getShiftsByManager(managerId));
    }

    @PostMapping("/assign")
    public ResponseEntity<ShiftAssignment> assignWorker(@RequestBody AssignShiftRequest request) {
        return ResponseEntity.ok(shiftService.assignWorker(request));
    }

    @GetMapping("/{shiftId}/workers")
    public ResponseEntity<List<ShiftAssignment>> getWorkersByShift(@PathVariable Long shiftId) {
        return ResponseEntity.ok(shiftService.getWorkersByShift(shiftId));
    }

    @GetMapping("/worker/{workerId}")
    public ResponseEntity<List<ShiftAssignment>> getShiftsByWorker(@PathVariable Long workerId) {
        return ResponseEntity.ok(shiftService.getShiftsByWorker(workerId));
    }
}

