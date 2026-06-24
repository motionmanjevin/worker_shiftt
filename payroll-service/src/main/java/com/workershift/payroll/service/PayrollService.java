package com.workershift.payroll.service;

import com.workershift.payroll.dto.PayslipRequest;
import com.workershift.payroll.model.Payslip;
import com.workershift.payroll.repository.PayslipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PayrollService {

    private final PayslipRepository payslipRepository;

    public Payslip generatePayslip(PayslipRequest request) {
        double totalPay = request.getHoursWorked() * request.getHourlyRate();

        Payslip payslip = Payslip.builder()
                .workerId(request.getWorkerId())
                .workerEmail(request.getWorkerEmail())
                .hoursWorked(request.getHoursWorked())
                .hourlyRate(request.getHourlyRate())
                .totalPay(totalPay)
                .payPeriodStart(request.getPayPeriodStart())
                .payPeriodEnd(request.getPayPeriodEnd())
                .build();

        return payslipRepository.save(payslip);
    }

    public List<Payslip> getPayslipsByWorker(Long workerId) {
        return payslipRepository.findByWorkerId(workerId);
    }

    public List<Payslip> getAllPayslips() {
        return payslipRepository.findAll();
    }
}

