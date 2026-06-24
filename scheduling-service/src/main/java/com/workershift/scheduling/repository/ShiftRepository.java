package com.workershift.scheduling.repository;

import com.workershift.scheduling.model.Shift;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShiftRepository extends JpaRepository<Shift, Long> {
    List<Shift> findByManagerId(Long managerId);
}

