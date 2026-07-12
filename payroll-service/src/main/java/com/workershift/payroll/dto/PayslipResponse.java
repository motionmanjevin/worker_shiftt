package com.workershift.payroll.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PayslipResponse {
    private UUID id;
    private UUID workerId;
    private String month;
    private BigDecimal totalHours;
    private BigDecimal hourlyRate;
    private BigDecimal grossPay;
    private Instant createdAt;
}
