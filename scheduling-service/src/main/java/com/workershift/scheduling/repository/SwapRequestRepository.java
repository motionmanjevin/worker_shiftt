package com.workershift.scheduling.repository;

import com.workershift.scheduling.entity.SwapRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SwapRequestRepository extends JpaRepository<SwapRequest, UUID> {
    List<SwapRequest> findByRequestedShiftFactoryId(UUID factoryId);
}
