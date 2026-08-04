package com.workershift.api.service;

import com.workershift.api.dto.ApiDtos.ReportFormatRequest;
import com.workershift.api.dto.ApiDtos.ReportFormatResponse;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReportService {

  private static final DateTimeFormatter FORMATTER =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm").withZone(ZoneId.systemDefault());

  public ReportFormatResponse format(ReportFormatRequest request) {
    List<String> lines = new ArrayList<>();
    String company = request.companyName() == null ? "Company" : request.companyName();
    lines.add(company + " — Worker Shift report");
    lines.add("Generated " + FORMATTER.format(Instant.now()));
    lines.add("");
    lines.add("Overview");
    lines.add("· Staff: " + request.totalStaff());
    lines.add("· Active shifts: " + request.activeShifts());
    lines.add("· Upcoming: " + request.upcomingShifts());
    lines.add("· Completed: " + request.completedShifts());
    lines.add("");

    appendSection(lines, "Upcoming shifts", request.upcomingShiftLines());
    appendSection(lines, "Performance", request.performanceLines());
    appendSection(lines, "Attendance", request.attendanceLines());
    appendSection(lines, "Team roster", request.rosterLines());

    return new ReportFormatResponse(String.join("\n", lines));
  }

  private static void appendSection(List<String> lines, String title, List<String> items) {
    if (items == null || items.isEmpty()) return;
    lines.add(title);
    lines.addAll(items);
    lines.add("");
  }
}
