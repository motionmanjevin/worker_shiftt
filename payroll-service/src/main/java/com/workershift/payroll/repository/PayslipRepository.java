package com.workershift.payroll.repository;

import com.workershift.payroll.model.Payslip;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PayslipRepository extends JpaRepository<Payslip, Long> {
    List<Payslip> findByWorkerId(Long workerId);
}

