package com.workershift.api.service;

import com.workershift.api.dto.ApiDtos.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ScheduleOptimizerService {

  private static final Map<String, List<String>> SKILL_HINTS = Map.of(
      "cut", List.of("cut", "fade", "trim", "barber", "stylist"),
      "color", List.of("color", "highlight", "balayage", "toner", "bleach"),
      "style", List.of("style", "blow", "updo", "bridal", "extension"),
      "front", List.of("front", "reception", "desk", "booking", "check-in")
  );

  public List<RecommendationDto> optimize(OptimizeRequest request) {
    List<ShiftDto> shifts = request.shifts() == null ? List.of() : request.shifts();
    List<StaffDto> staff = request.staff() == null ? List.of() : request.staff();
    int maxHours = request.maxHoursPerWeek() == null ? 40 : request.maxHoursPerWeek();
    boolean skillMatching = request.skillMatching() == null || request.skillMatching();

    Map<String, Double> staffHours = new HashMap<>();
    for (ShiftDto shift : shifts) {
      if (isInactive(shift.status())) continue;
      double duration = hoursBetween(shift.startTime(), shift.endTime());
      for (AssignmentDto a : safeAssignments(shift)) {
        if (a.staffId() != null) {
          staffHours.merge(a.staffId(), duration, Double::sum);
        }
      }
    }

    List<ShiftDto> upcoming = shifts.stream()
        .filter(s -> "scheduled".equalsIgnoreCase(s.status()) || "in_progress".equalsIgnoreCase(s.status()))
        .sorted(Comparator.comparing(s -> Instant.parse(normalizeIso(s.startTime()))))
        .toList();

    List<RecommendationDto> recommendations = new ArrayList<>();

    for (ShiftDto shift : upcoming) {
      double shiftDuration = hoursBetween(shift.startTime(), shift.endTime());
      Set<String> assignedIds = safeAssignments(shift).stream()
          .map(AssignmentDto::staffId)
          .filter(Objects::nonNull)
          .collect(Collectors.toCollection(HashSet::new));
      int assignedCount = assignedIds.size();
      int minStaff = Math.max(1, shift.minStaff() == null ? 1 : shift.minStaff());
      int maxStaff = Math.max(minStaff, shift.maxStaff() == null ? minStaff + 2 : shift.maxStaff());
      int hardNeeded = Math.max(0, minStaff - assignedCount);
      int softNeeded = Math.max(0, maxStaff - assignedCount);
      int fillTarget = hardNeeded > 0 ? hardNeeded : Math.min(1, softNeeded);

      List<Ranked> eligible = rankEligible(staff, assignedIds, staffHours, shiftDuration, maxHours, shift, skillMatching, true);

      if (fillTarget > 0) {
        for (Ranked ranked : eligible.stream().limit(fillTarget).toList()) {
          String kind = hardNeeded > 0 ? "fill" : "backup";
          recommendations.add(toRec(shift, ranked, kind,
              kind.equals("fill")
                  ? generateReason(ranked.member(), ranked.skillMatch())
                  : "Optional extra coverage · " + generateReason(ranked.member(), ranked.skillMatch())));
          staffHours.merge(ranked.member().id(), shiftDuration, Double::sum);
          assignedIds.add(ranked.member().id());
        }
      }

      for (AssignmentDto assignment : safeAssignments(shift)) {
        StaffDto member = staff.stream()
            .filter(s -> Objects.equals(s.id(), assignment.staffId()))
            .findFirst()
            .orElse(assignment.staff());
        if (member == null) continue;
        double skillMatch = calculateSkillMatch(member, shift);
        recommendations.add(toRec(shift, new Ranked(member, skillMatch), "review",
            skillMatch >= 0.75
                ? "Strong fit already assigned · " + nz(member.position(), "stylist") + " matches this service mix."
                : "On roster · consider pairing with a stronger " + serviceLabel(shift) + " specialist if volume spikes."));
      }

      if (assignedIds.size() < maxStaff && hardNeeded == 0) {
        for (Ranked ranked : rankEligible(staff, assignedIds, staffHours, shiftDuration, maxHours, shift, skillMatching, true)
            .stream().filter(r -> r.skillMatch() >= 0.7).limit(1).toList()) {
          boolean already = recommendations.stream().anyMatch(r ->
              Objects.equals(r.shiftId(), shift.id())
                  && Objects.equals(r.staffId(), ranked.member().id())
                  && "backup".equals(r.kind()));
          if (already) continue;
          recommendations.add(toRec(shift, ranked, "backup",
              "Recommended standby for " + serviceLabel(shift) + " · free capacity under max staff."));
        }
      }
    }

    Map<String, Integer> order = Map.of("fill", 0, "backup", 1, "review", 2);
    return recommendations.stream()
        .sorted(Comparator
            .comparingInt((RecommendationDto r) -> order.getOrDefault(r.kind(), 2))
            .thenComparing(Comparator.comparingDouble(RecommendationDto::confidence).reversed()))
        .limit(24)
        .toList();
  }

  private List<Ranked> rankEligible(
      List<StaffDto> staff,
      Set<String> assignedIds,
      Map<String, Double> staffHours,
      double shiftDuration,
      int maxHours,
      ShiftDto shift,
      boolean skillMatching,
      boolean excludeAssigned
  ) {
    return staff.stream()
        .filter(s -> s.isActive() == null || s.isActive())
        .filter(s -> !"admin".equalsIgnoreCase(nz(s.role(), "")) && !"super_admin".equalsIgnoreCase(nz(s.role(), "")))
        .filter(s -> !excludeAssigned || !assignedIds.contains(s.id()))
        .filter(s -> staffHours.getOrDefault(s.id(), 0.0) + shiftDuration <= maxHours)
        .map(s -> new Ranked(s, skillMatching ? calculateSkillMatch(s, shift) : 0.8))
        .sorted(Comparator
            .comparingDouble(Ranked::skillMatch).reversed()
            .thenComparingDouble(r -> staffHours.getOrDefault(r.member().id(), 0.0)))
        .toList();
  }

  private RecommendationDto toRec(ShiftDto shift, Ranked ranked, String kind, String reason) {
    return new RecommendationDto(
        shift.id(),
        ranked.member().id(),
        ranked.member().fullName(),
        shift.title(),
        shift.startTime(),
        shift.endTime(),
        Math.min(0.95, 0.62 + ranked.skillMatch() * 0.33),
        reason,
        kind
    );
  }

  private double calculateSkillMatch(StaffDto staff, ShiftDto shift) {
    String bucket = serviceBucket(shift);
    List<String> required = SKILL_HINTS.getOrDefault(bucket, List.of());
    List<String> staffSkills = Optional.ofNullable(staff.skills()).orElse(List.of()).stream()
        .map(String::toLowerCase).toList();
    String position = (nz(staff.position(), "") + " " + nz(staff.department(), "")).toLowerCase();
    if (required.isEmpty()) return 0.7;
    long matches = required.stream().filter(r -> {
      String rl = r.toLowerCase();
      return staffSkills.stream().anyMatch(s -> s.contains(rl) || rl.contains(s)) || position.contains(rl);
    }).count();
    if (matches == 0 && staffSkills.isEmpty()) return 0.55;
    return Math.min(1.0, 0.4 + (double) matches / required.size());
  }

  private String serviceBucket(ShiftDto shift) {
    String title = (nz(shift.title(), "") + " " + nz(shift.description(), "") + " " + nz(shift.notes(), "")).toLowerCase();
    if (title.matches(".*(color|highlight|balayage|toner|bleach).*")) return "color";
    if (title.matches(".*(style|blow|updo|bridal|extension).*")) return "style";
    if (title.matches(".*(front|reception|desk|check.?in|book).*")) return "front";
    return "cut";
  }

  private String serviceLabel(ShiftDto shift) {
    return switch (serviceBucket(shift)) {
      case "color" -> "color";
      case "style" -> "styling";
      case "front" -> "front desk";
      default -> "cuts";
    };
  }

  private String generateReason(StaffDto staff, double skillMatch) {
    List<String> reasons = new ArrayList<>();
    if (skillMatch >= 0.8) reasons.add("Strong match for this salon service type");
    else if (skillMatch >= 0.6) reasons.add("Solid fit for chair / floor coverage");
    else reasons.add("Available to cover open slots");
    if (staff.position() != null && !staff.position().isBlank()) {
      reasons.add(staff.position() + " on the team");
    }
    reasons.add("Within weekly hour limits");
    return String.join(". ", reasons) + ".";
  }

  private static List<AssignmentDto> safeAssignments(ShiftDto shift) {
    return shift.assignments() == null ? List.of() : shift.assignments();
  }

  private static boolean isInactive(String status) {
    return "cancelled".equalsIgnoreCase(status) || "completed".equalsIgnoreCase(status);
  }

  private static double hoursBetween(String start, String end) {
    try {
      return ChronoUnit.MINUTES.between(Instant.parse(normalizeIso(start)), Instant.parse(normalizeIso(end))) / 60.0;
    } catch (Exception e) {
      return 4.0;
    }
  }

  private static String normalizeIso(String value) {
    if (value == null) return Instant.now().toString();
    if (value.length() == 10) return value + "T00:00:00Z";
    if (!value.endsWith("Z") && !value.contains("+")) return value + "Z";
    return value;
  }

  private static String nz(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private record Ranked(StaffDto member, double skillMatch) {}
}
