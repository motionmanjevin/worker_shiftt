package com.workershift.payroll.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.GenericGenerator;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "worker_rates")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkerRate {

    @Id
    @GeneratedValue(generator = "UUID")
    @GenericGenerator(name = "UUID", strategy = "org.hibernate.id.UUIDGenerator")
    private UUID id;

    @Column(name = "worker_id", unique = true, nullable = false)
    private UUID workerId;

    @Column(name = "hourly_rate", nullable = false)
    private BigDecimal hourlyRate;
}
