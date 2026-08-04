package com.workershift.api.web;

import com.workershift.api.dto.ApiDtos.*;
import com.workershift.api.service.PerformanceAnalysisService;
import com.workershift.api.service.ReportService;
import com.workershift.api.service.ScheduleOptimizerService;
import com.workershift.api.service.VerificationAnalysisService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {

  private final ScheduleOptimizerService scheduleOptimizerService;
  private final VerificationAnalysisService verificationAnalysisService;
  private final PerformanceAnalysisService performanceAnalysisService;
  private final ReportService reportService;

  public ApiController(
      ScheduleOptimizerService scheduleOptimizerService,
      VerificationAnalysisService verificationAnalysisService,
      PerformanceAnalysisService performanceAnalysisService,
      ReportService reportService
  ) {
    this.scheduleOptimizerService = scheduleOptimizerService;
    this.verificationAnalysisService = verificationAnalysisService;
    this.performanceAnalysisService = performanceAnalysisService;
    this.reportService = reportService;
  }

  @GetMapping("/health")
  public HealthResponse health() {
    return new HealthResponse("ok", "workershift-api", "compute");
  }

  @PostMapping("/v1/schedule/optimize")
  public List<RecommendationDto> optimize(@RequestBody OptimizeRequest request) {
    return scheduleOptimizerService.optimize(request);
  }

  @PostMapping("/v1/verification/analyze")
  public VerificationResponse verify(@RequestBody VerificationRequest request) {
    return verificationAnalysisService.analyze(request);
  }

  @PostMapping("/v1/performance/analyze")
  public PerformanceAnalyzeResponse performance(@RequestBody PerformanceAnalyzeRequest request) {
    return performanceAnalysisService.analyze(request);
  }

  @PostMapping("/v1/reports/format")
  public ReportFormatResponse report(@RequestBody ReportFormatRequest request) {
    return reportService.format(request);
  }

  @GetMapping("/v1/ping")
  public ResponseEntity<Map<String, Object>> ping() {
    return ResponseEntity.ok(Map.of(
        "ok", true,
        "message", "Worker Shift API ready",
        "supabase", "Auth + data stay on Supabase; this service handles compute APIs"
    ));
  }
}
