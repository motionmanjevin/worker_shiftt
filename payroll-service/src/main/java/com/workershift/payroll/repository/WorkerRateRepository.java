package com.workershift.payroll.repository;

import com.workershift.payroll.entity.WorkerRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface WorkerRateRepository extends JpaRepository<WorkerRate, UUID> {
    Optional<WorkerRate> findByWorkerId(UUID workerId);
}
