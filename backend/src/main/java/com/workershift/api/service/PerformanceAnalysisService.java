package com.workershift.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.workershift.api.dto.ApiDtos.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class PerformanceAnalysisService {

  private final ObjectMapper objectMapper;
  private final RestTemplate restTemplate = new RestTemplate();

  @Value("${workershift.openai.api-key:}")
  private String openAiApiKey;

  @Value("${workershift.openai.model:gpt-4o-mini}")
  private String openAiModel;

  public PerformanceAnalysisService(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  public PerformanceAnalyzeResponse analyze(PerformanceAnalyzeRequest request) {
    PerformanceScores scores = request.scores() == null
        ? new PerformanceScores(0.7, 0.85, 0.7, 0.85, 0.7)
        : request.scores();

    if (request.preferOpenAi() && openAiApiKey != null && openAiApiKey.length() > 10) {
      try {
        return callOpenAi(request, scores);
      } catch (Exception ignored) {
        // fall through to local
      }
    }
    return localAnalysis(request, scores);
  }

  private PerformanceAnalyzeResponse localAnalysis(PerformanceAnalyzeRequest request, PerformanceScores scores) {
    String name = blank(request.fullName(), "Stylist");
    String role = blank(request.position(), blank(request.department(), "the salon floor"));
    double overall = scores.overallScore();
    double punctuality = scores.punctualityScore();
    double completion = scores.completionRate();
    double quality = scores.avgQuality();
    double efficiency = scores.efficiencyScore();

    String analysis;
    List<String> strengths = new ArrayList<>();
    List<String> areas = new ArrayList<>();
    List<String> recommendations = new ArrayList<>();

    if (overall >= 0.9) {
      analysis = name + " is a standout on " + role + ". Clients and chair turns look consistently strong across cuts, color support, and station readiness.";
      strengths.addAll(List.of(
          "Excellent client-facing finish quality",
          "Reliable for peak booking windows",
          "Keeps stations salon-ready"));
      recommendations.addAll(List.of(
          "Feature for premium color or bridal bookings",
          "Pair junior stylists for shadowing on busy Saturdays",
          "Consider lead stylist or educator track"));
    } else if (overall >= 0.8) {
      analysis = name + " is a dependable salon contributor on " + role + ". Service flow and task completion are solid; a few tweaks could lift rebooking and ticket average.";
      strengths.addAll(List.of("Steady service completion", "Good chair-side consistency", "Trusted for regular clients"));
      if (efficiency < 0.85) areas.add("Faster transition between guests without rushing finish");
      recommendations.addAll(List.of(
          "Add one retail suggestion per guest",
          "Practice timed blow-dry sets before weekend rushes",
          "Cross-train on a secondary service (color or front desk)"));
    } else if (completion > 0 || overall > 0.4) {
      analysis = name + " shows potential on " + role + ", but salon KPIs need coaching — especially guest flow, finish consistency, or on-time starts.";
      if (punctuality < 0.85) areas.add("On-time open / first guest readiness");
      if (completion < 0.8) areas.add("Closing assigned floor tasks before clock-out");
      if (quality < 0.85) areas.add("Finish quality and consultation consistency");
      recommendations.addAll(List.of(
          "Daily huddle check-in with floor lead",
          "Shadow a senior stylist for two peak shifts",
          "Use a closing checklist for sanitize + restock"));
    } else {
      analysis = name + " has limited recorded salon task activity yet. Scores will fill in as they complete assigned shift work.";
      recommendations.add("Assign clear opening/closing tasks on the next shift");
    }

    if (punctuality >= 0.95) strengths.add("Excellent punctuality for openers");
    if (completion >= 0.9) strengths.add("High task completion on assigned shift work");
    if (quality >= 0.9) strengths.add("Client-ready finish quality");

    return new PerformanceAnalyzeResponse(
        overall, punctuality, completion, quality, efficiency,
        analysis, recommendations, strengths, areas, "local");
  }

  private PerformanceAnalyzeResponse callOpenAi(PerformanceAnalyzeRequest request, PerformanceScores scores)
      throws Exception {
    String tasks = request.taskSummaries() == null ? "" : String.join("\n", request.taskSummaries());
    Map<String, Object> body = new HashMap<>();
    body.put("model", openAiModel);
    body.put("response_format", Map.of("type", "json_object"));
    body.put("messages", List.of(
        Map.of(
            "role", "system",
            "content", "You are a hair salon workforce coach. Analyze stylist and floor staff performance for a salon (cuts, color, styling, front desk). Respond in JSON with fields: analysis, recommendations (array), strengths (array), areasForImprovement (array). Keep language practical for salon managers."
        ),
        Map.of(
            "role", "user",
            "content", "Analyze salon performance for " + blank(request.fullName(), "staff")
                + " (" + blank(request.position(), "stylist") + " / " + blank(request.department(), "salon floor") + "):\nScores: "
                + objectMapper.writeValueAsString(scores) + "\nAssigned tasks:\n" + tasks
        )
    ));

    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_JSON);
    headers.setBearerAuth(openAiApiKey);
    ResponseEntity<String> response = restTemplate.exchange(
        "https://api.openai.com/v1/chat/completions",
        HttpMethod.POST,
        new HttpEntity<>(body, headers),
        String.class
    );

    JsonNode root = objectMapper.readTree(response.getBody());
    JsonNode parsed = objectMapper.readTree(root.path("choices").path(0).path("message").path("content").asText("{}"));

    return new PerformanceAnalyzeResponse(
        scores.overallScore(),
        scores.punctualityScore(),
        scores.completionRate(),
        scores.avgQuality(),
        scores.efficiencyScore(),
        parsed.path("analysis").asText("Analysis unavailable"),
        readStringArray(parsed.path("recommendations")),
        readStringArray(parsed.path("strengths")),
        readStringArray(parsed.path("areasForImprovement")),
        "openai"
    );
  }

  private static List<String> readStringArray(JsonNode node) {
    List<String> out = new ArrayList<>();
    if (node != null && node.isArray()) {
      node.forEach(n -> out.add(n.asText()));
    }
    return out;
  }

  private static String blank(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }
}
