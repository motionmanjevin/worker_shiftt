import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { PerformanceOverview } from '@/components/ui/PerformanceChart';
import { LoadingSpinner } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { useAuthStore } from '@/stores/authStore';
import { performanceService } from '@/services/performanceService';
import { jobService } from '@/services/jobService';
import { AIAnalysisResult } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';

export default function StaffPerformanceScreen() {
  const { user } = useAuthStore();
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalysis = useCallback(async () => {
    if (!user) return;
    const jobs = await jobService.getStaffJobAssignments(user.id);
    const result = await performanceService.analyzeStaffPerformance(user.id, jobs);
    setAnalysis(result);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  if (loading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner message="Analyzing your shifts…" />
      </ScreenContainer>
    );
  }

  if (!analysis) return null;

  return (
    <ScreenContainer onRefresh={loadAnalysis}>
      <GlassHeader title="Performance" />

      <FadeIn>
        <PerformanceOverview
          overallScore={analysis.overallScore}
          punctualityScore={analysis.punctualityScore}
          taskCompletionRate={analysis.taskCompletionRate}
          qualityScore={analysis.qualityScore}
          efficiencyScore={analysis.efficiencyScore}
        />
      </FadeIn>

      <View style={styles.section}>
        <SectionHeader title="Summary" />
        <View style={styles.card}>
          <Text style={styles.analysisText}>{analysis.analysis}</Text>
        </View>
      </View>

      {analysis.strengths.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Strengths" />
          {analysis.strengths.map((s, i) => (
            <View key={i} style={styles.listItem}>
              <Ionicons name="heart" size={18} color={colors.primary} />
              <Text style={styles.listText}>{s}</Text>
            </View>
          ))}
        </View>
      )}

      {analysis.areasForImprovement.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Growth areas" />
          {analysis.areasForImprovement.map((a, i) => (
            <View key={i} style={styles.listItem}>
              <Ionicons name="arrow-up-circle" size={18} color={colors.warning} />
              <Text style={styles.listText}>{a}</Text>
            </View>
          ))}
        </View>
      )}

      {analysis.recommendations.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Recommendations" />
          {analysis.recommendations.map((r, i) => (
            <View key={i} style={styles.listItem}>
              <Ionicons name="bulb" size={18} color={colors.primary} />
              <Text style={styles.listText}>{r}</Text>
            </View>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.xxl },
  card: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
  },
  analysisText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 21,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  listText: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text.primary,
    flex: 1,
    lineHeight: 20,
  },
});
