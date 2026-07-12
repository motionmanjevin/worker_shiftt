package com.workershift.payroll.repository;

import com.workershift.payroll.entity.PayrollRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PayrollRecordRepository extends JpaRepository<PayrollRecord, UUID> {
    List<PayrollRecord> findByMonth(String month);
    Optional<PayrollRecord> findByWorkerIdAndMonth(UUID workerId, String month);
}
