package com.workershift.payroll.controller;

import com.workershift.payroll.dto.*;
import com.workershift.payroll.service.PayrollService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/payroll")
@RequiredArgsConstructor
public class PayrollController {

    private final PayrollService payrollService;

    @PostMapping("/calculate")
    public ResponseEntity<Void> calculatePayroll(@Valid @RequestBody CalculatePayrollRequest request) {
        payrollService.calculatePayroll(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/payslip/{workerId}/{month}")
    public ResponseEntity<PayslipResponse> getPayslip(@PathVariable UUID workerId, @PathVariable String month) {
        return ResponseEntity.ok(payrollService.getPayslip(workerId, month));
    }

    @GetMapping("/reports/monthly")
    public ResponseEntity<List<PayslipResponse>> getMonthlyPayrollReport(@RequestParam String month) {
        return ResponseEntity.ok(payrollService.getMonthlyPayrollReport(month));
    }
}
