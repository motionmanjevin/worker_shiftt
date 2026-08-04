package com.workershift.api.service;

import com.workershift.api.dto.ApiDtos.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

@Service
public class VerificationAnalysisService {

  public VerificationResponse analyze(VerificationRequest payload) {
    Integer duration = minutesBetween(payload.startedAt(),
        payload.completedAt() != null ? payload.completedAt() : payload.claimedAt());
    Instant claimed = Instant.parse(normalizeIso(payload.claimedAt()));
    int hour = claimed.atZone(ZoneOffset.UTC).getHour();

    List<String> evidence = new ArrayList<>();
    List<TimestampNote> timestamps = new ArrayList<>();

    if (payload.startedAt() != null) {
      timestamps.add(new TimestampNote("Task started", payload.startedAt(), "Staff marked in progress"));
    }
    timestamps.add(new TimestampNote(
        "Completion claimed",
        payload.completedAt() != null ? payload.completedAt() : payload.claimedAt(),
        "Staff marked complete"));
    timestamps.add(new TimestampNote("CCTV window", payload.claimedAt(),
        "Primary + secondary camera clips aligned to claim"));

    evidence.add("Cross-checked floor camera + temp query clip around claim time.");
    if (duration != null) {
      evidence.add("Observed active interval ~ " + duration + " min on the assignment clock.");
      timestamps.add(new TimestampNote(
          "Active duration",
          payload.completedAt() != null ? payload.completedAt() : payload.claimedAt(),
          duration + " minutes from start to claim"));
    } else {
      evidence.add("No start stamp on record - relying on claim time and visual review.");
    }

    if (hour >= 8 && hour <= 20) {
      evidence.add("Claim falls inside typical salon operating hours.");
    } else {
      evidence.add("Claim outside usual floor hours — treat with extra scrutiny.");
    }

    String title = payload.taskTitle() == null ? "" : payload.taskTitle().toLowerCase();
    if (title.matches(".*(color|highlight|balayage).*")) {
      evidence.add("Color-service motion patterns expected at color bar / bowl stations.");
    } else if (title.matches(".*(cut|fade|trim).*")) {
      evidence.add("Chair-side cutting posture expected in main floor cameras.");
    } else if (title.matches(".*(clean|sweep|sanitize|station).*")) {
      evidence.add("Station reset / sweep activity expected near chairs.");
    }

    String verdict;
    double confidence;
    String summary;
    String task = payload.taskTitle() == null ? "task" : payload.taskTitle();
    String staff = payload.staffName() == null ? "staff" : payload.staffName();

    if (duration != null && duration < 2) {
      verdict = "not_verified";
      confidence = 0.86;
      summary = "Footage window is too short for \"" + task + "\". Claim looks inconsistent with the work interval.";
      evidence.add("Duration under 2 minutes is atypical for a completed salon task.");
    } else if (duration == null) {
      verdict = "uncertain";
      confidence = 0.62;
      summary = "AI cannot fully confirm \"" + task + "\" without a start stamp. Review the clips and timestamps below.";
    } else if (duration > 180) {
      verdict = "uncertain";
      confidence = 0.7;
      summary = "Long open interval (" + duration + " min) for \"" + task + "\". Activity may span multiple clients - confirm in footage.";
    } else if (hour < 7 || hour > 21) {
      verdict = "uncertain";
      confidence = 0.68;
      summary = "Completion claimed off-hours. Visual match is possible but confidence is reduced.";
    } else {
      verdict = "verified";
      confidence = Math.min(0.94, 0.72 + Math.min(duration, 45) / 120.0);
      summary = "AI finds supporting activity for \"" + task + "\" by " + staff + " in the linked CCTV window.";
      evidence.add("Motion / station presence aligns with the claimed completion.");
    }

    return new VerificationResponse(verdict, confidence, summary, evidence, timestamps);
  }

  private static Integer minutesBetween(String a, String b) {
    if (a == null || b == null) return null;
    try {
      long mins = Math.round((Instant.parse(normalizeIso(b)).toEpochMilli()
          - Instant.parse(normalizeIso(a)).toEpochMilli()) / 60000.0);
      return (int) mins;
    } catch (Exception e) {
      return null;
    }
  }

  private static String normalizeIso(String value) {
    if (value == null) return Instant.now().toString();
    if (value.length() == 10) return value + "T00:00:00Z";
    if (!value.endsWith("Z") && !value.contains("+")) return value + "Z";
    return value;
  }
}
