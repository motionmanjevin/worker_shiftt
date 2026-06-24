package com.workershift.payroll.controller;

import com.workershift.payroll.dto.PayslipRequest;
import com.workershift.payroll.model.Payslip;
import com.workershift.payroll.service.PayrollService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payroll")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PayrollController {

    private final PayrollService payrollService;

    @PostMapping("/generate")
    public ResponseEntity<Payslip> generatePayslip(@RequestBody PayslipRequest request) {
        return ResponseEntity.ok(payrollService.generatePayslip(request));
    }

    @GetMapping("/worker/{workerId}")
    public ResponseEntity<List<Payslip>> getPayslipsByWorker(@PathVariable Long workerId) {
        return ResponseEntity.ok(payrollService.getPayslipsByWorker(workerId));
    }

    @GetMapping("/all")
    public ResponseEntity<List<Payslip>> getAllPayslips() {
        return ResponseEntity.ok(payrollService.getAllPayslips());
    }
}

