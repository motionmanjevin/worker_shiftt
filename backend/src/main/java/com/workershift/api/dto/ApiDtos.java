package com.workershift.api.dto;

import java.util.List;

public final class ApiDtos {
  private ApiDtos() {}

  public record StaffDto(
      String id,
      String fullName,
      String role,
      String position,
      String department,
      Boolean isActive,
      List<String> skills
  ) {}

  public record AssignmentDto(String staffId, StaffDto staff) {}

  public record ShiftDto(
      String id,
      String title,
      String description,
      String notes,
      String startTime,
      String endTime,
      String status,
      Integer minStaff,
      Integer maxStaff,
      List<AssignmentDto> assignments
  ) {}

  public record OptimizeRequest(
      List<ShiftDto> shifts,
      List<StaffDto> staff,
      Integer maxHoursPerWeek,
      Boolean skillMatching
  ) {}

  public record RecommendationDto(
      String shiftId,
      String staffId,
      String staffName,
      String shiftTitle,
      String startTime,
      String endTime,
      double confidence,
      String reason,
      String kind
  ) {}

  public record VerificationRequest(
      String jobAssignmentId,
      String staffId,
      String staffName,
      String taskTitle,
      String shiftTitle,
      String startedAt,
      String completedAt,
      String claimedAt,
      String footagePrimary,
      String footageSecondary
  ) {}

  public record TimestampNote(String label, String at, String note) {}

  public record VerificationResponse(
      String verdict,
      double confidence,
      String summary,
      List<String> evidence,
      List<TimestampNote> timestamps
  ) {}

  public record PerformanceScores(
      double overallScore,
      double punctualityScore,
      double completionRate,
      double avgQuality,
      double efficiencyScore
  ) {}

  public record PerformanceAnalyzeRequest(
      String staffId,
      String fullName,
      String position,
      String department,
      PerformanceScores scores,
      List<String> taskSummaries,
      boolean preferOpenAi
  ) {}

  public record PerformanceAnalyzeResponse(
      double overallScore,
      double punctualityScore,
      double taskCompletionRate,
      double qualityScore,
      double efficiencyScore,
      String analysis,
      List<String> recommendations,
      List<String> strengths,
      List<String> areasForImprovement,
      String source
  ) {}

  public record ReportFormatRequest(
      String companyName,
      int totalStaff,
      int activeShifts,
      int upcomingShifts,
      int completedShifts,
      List<String> upcomingShiftLines,
      List<String> performanceLines,
      List<String> attendanceLines,
      List<String> rosterLines
  ) {}

  public record ReportFormatResponse(String report) {}

  public record HealthResponse(String status, String service, String role) {}
}
