package com.workershift.payroll.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class PayslipRequest {
    private Long workerId;
    private String workerEmail;
    private Double hoursWorked;
    private Double hourlyRate;
    private LocalDate payPeriodStart;
    private LocalDate payPeriodEnd;
}


