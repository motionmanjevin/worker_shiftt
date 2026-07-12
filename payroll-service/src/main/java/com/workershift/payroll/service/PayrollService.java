package com.workershift.payroll.service;

import com.workershift.payroll.dto.*;
import com.workershift.payroll.entity.PayrollRecord;
import com.workershift.payroll.entity.WorkerRate;
import com.workershift.payroll.exception.ResourceNotFoundException;
import com.workershift.payroll.repository.PayrollRecordRepository;
import com.workershift.payroll.repository.WorkerRateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PayrollService {

    private final PayrollRecordRepository payrollRecordRepository;
    private final WorkerRateRepository workerRateRepository;

    @Transactional
    public void calculatePayroll(CalculatePayrollRequest request) {
        List<WorkerRate> workerRates = workerRateRepository.findAll();
        for (WorkerRate workerRate : workerRates) {
            BigDecimal totalHours = new BigDecimal("160"); // Placeholder - normally from attendance
            BigDecimal grossPay = totalHours.multiply(workerRate.getHourlyRate()).setScale(2, RoundingMode.HALF_UP);

            PayrollRecord record = payrollRecordRepository.findByWorkerIdAndMonth(workerRate.getWorkerId(), request.getMonth())
                    .orElse(new PayrollRecord());
            record.setWorkerId(workerRate.getWorkerId());
            record.setMonth(request.getMonth());
            record.setTotalHours(totalHours);
            record.setHourlyRate(workerRate.getHourlyRate());
            record.setGrossPay(grossPay);
            payrollRecordRepository.save(record);
        }
    }

    public PayslipResponse getPayslip(UUID workerId, String month) {
        PayrollRecord record = payrollRecordRepository.findByWorkerIdAndMonth(workerId, month)
                .orElseThrow(() -> new ResourceNotFoundException("Payslip not found"));
        return convertToResponse(record);
    }

    public List<PayslipResponse> getMonthlyPayrollReport(String month) {
        return payrollRecordRepository.findByMonth(month).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private PayslipResponse convertToResponse(PayrollRecord record) {
        return new PayslipResponse(
                record.getId(),
                record.getWorkerId(),
                record.getMonth(),
                record.getTotalHours(),
                record.getHourlyRate(),
                record.getGrossPay(),
                record.getCreatedAt()
        );
    }
}
