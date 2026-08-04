import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  PerformanceMetric,
  AIAnalysisResult,
  Profile,
  JobAssignment,
  AttendanceRecord,
} from '@/types';
import { DEMO_PERFORMANCE, DEMO_STAFF, DEMO_JOB_ASSIGNMENTS, DEMO_JOBS } from '@/data/demo';
import { jobService } from '@/services/jobService';
import { staffService } from '@/services/staffService';
import { apiRequest, isApiConfigured } from '@/lib/api';

function scoresFromAssignments(
  assignments: JobAssignment[],
  attendance?: AttendanceRecord[],
  shiftStarts?: string[]
) {
  const completedJobs = assignments.filter((ja) => ja.status === 'completed');
  const totalJobs = assignments.length;
  const completionRate = totalJobs > 0 ? completedJobs.length / totalJobs : 0;
  const avgQuality =
    completedJobs.length > 0
      ? completedJobs.reduce((sum, ja) => sum + (ja.quality_score ?? 0.88), 0) / completedJobs.length
      : completionRate > 0
        ? 0.85
        : 0.7;

  let punctualityScore = 0.85;
  if (attendance?.length && shiftStarts?.length) {
    const firstClock = attendance
      .map((a) => a.clock_in)
      .filter(Boolean)
      .sort()[0];
    const shiftStart = shiftStarts.sort()[0];
    if (firstClock && shiftStart) {
      const lateMs = new Date(firstClock).getTime() - new Date(shiftStart).getTime();
      if (lateMs <= 5 * 60 * 1000) punctualityScore = 0.98;
      else if (lateMs <= 15 * 60 * 1000) punctualityScore = 0.9;
      else if (lateMs <= 30 * 60 * 1000) punctualityScore = 0.75;
      else punctualityScore = 0.55;
    }
  } else if (completionRate >= 0.8) {
    punctualityScore = 0.9;
  }

  const inProgressBoost = assignments.some((a) => a.status === 'in_progress') ? 0.05 : 0;
  const efficiencyScore = Math.min(0.98, Math.max(0.4, completionRate * 0.92 + inProgressBoost));
  const overallScore = (punctualityScore + completionRate + avgQuality + efficiencyScore) / 4;

  return {
    punctualityScore,
    completionRate,
    avgQuality,
    efficiencyScore,
    overallScore,
    jobsCompleted: completedJobs.length,
    jobsTotal: totalJobs,
  };
}

export const performanceService = {
  /**
   * Live company performance from real task/attendance activity.
   * Falls back to stored performance_metrics rows only in demo mode.
   */
  async getPerformanceMetrics(companyId: string): Promise<PerformanceMetric[]> {
    if (!isSupabaseConfigured) {
      return DEMO_PERFORMANCE.map((p) => ({
        ...p,
        staff: DEMO_STAFF.find((s) => s.id === p.staff_id),
      }));
    }

    const staff = await staffService.getStaff(companyId);
    const metrics: PerformanceMetric[] = [];

    for (const member of staff) {
      if (member.role === 'admin' || member.role === 'super_admin') continue;

      const assignments = await jobService.getStaffJobAssignments(member.id);
      if (assignments.length === 0) continue;

      let attendance: AttendanceRecord[] = [];
      try {
        const { data } = await supabase
          .from('attendance_records')
          .select('*')
          .eq('staff_id', member.id)
          .order('clock_in', { ascending: false })
          .limit(20);
        attendance = (data as AttendanceRecord[]) ?? [];
      } catch {
        attendance = [];
      }

      const scores = scoresFromAssignments(assignments, attendance);
      const analysis = this.generateLocalAnalysis(member, {
        overallScore: scores.overallScore,
        punctualityScore: scores.punctualityScore,
        completionRate: scores.completionRate,
        avgQuality: scores.avgQuality,
        efficiencyScore: scores.efficiencyScore,
      });

      const metric: PerformanceMetric = {
        id: `live-${member.id}`,
        staff_id: member.id,
        company_id: companyId,
        punctuality_score: scores.punctualityScore,
        task_completion_rate: scores.completionRate,
        quality_score: scores.avgQuality,
        efficiency_score: scores.efficiencyScore,
        overall_score: scores.overallScore,
        jobs_completed: scores.jobsCompleted,
        jobs_total: scores.jobsTotal,
        ai_analysis: analysis.analysis,
        ai_recommendations: analysis.recommendations,
        created_at: new Date().toISOString(),
        staff: member,
      };

      metrics.push(metric);

      // Best-effort persist for history (admin RLS)
      void this.persistMetric(metric).catch(() => undefined);
    }

    return metrics.sort((a, b) => (b.overall_score ?? 0) - (a.overall_score ?? 0));
  },

  async persistMetric(metric: PerformanceMetric): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('performance_metrics').insert({
      staff_id: metric.staff_id,
      company_id: metric.company_id,
      punctuality_score: metric.punctuality_score,
      task_completion_rate: metric.task_completion_rate,
      quality_score: metric.quality_score,
      efficiency_score: metric.efficiency_score,
      overall_score: metric.overall_score,
      jobs_completed: metric.jobs_completed,
      jobs_total: metric.jobs_total,
      ai_analysis: metric.ai_analysis,
      ai_recommendations: metric.ai_recommendations,
      period_start: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
      period_end: new Date().toISOString().slice(0, 10),
    });
    if (error) throw error;
  },

  async getStaffPerformance(staffId: string): Promise<PerformanceMetric | null> {
    if (!isSupabaseConfigured) {
      return DEMO_PERFORMANCE.find((p) => p.staff_id === staffId) ?? null;
    }

    const assignments = await jobService.getStaffJobAssignments(staffId);
    if (assignments.length === 0) {
      const { data } = await supabase
        .from('performance_metrics')
        .select('*')
        .eq('staff_id', staffId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return (data as PerformanceMetric) ?? null;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', staffId)
      .maybeSingle();

    const scores = scoresFromAssignments(assignments);
    const staff = profile as Profile | undefined;
    const analysis = this.generateLocalAnalysis(staff, {
      overallScore: scores.overallScore,
      punctualityScore: scores.punctualityScore,
      completionRate: scores.completionRate,
      avgQuality: scores.avgQuality,
      efficiencyScore: scores.efficiencyScore,
    });

    return {
      id: `live-${staffId}`,
      staff_id: staffId,
      company_id: staff?.company_id ?? '',
      punctuality_score: scores.punctualityScore,
      task_completion_rate: scores.completionRate,
      quality_score: scores.avgQuality,
      efficiency_score: scores.efficiencyScore,
      overall_score: scores.overallScore,
      jobs_completed: scores.jobsCompleted,
      jobs_total: scores.jobsTotal,
      ai_analysis: analysis.analysis,
      ai_recommendations: analysis.recommendations,
      created_at: new Date().toISOString(),
      staff,
    };
  },

  async analyzeStaffPerformance(
    staffId: string,
    jobAssignments?: JobAssignment[],
    staffProfile?: Profile
  ): Promise<AIAnalysisResult> {
    let staff = staffProfile ?? DEMO_STAFF.find((s) => s.id === staffId);
    let assignments =
      jobAssignments ?? DEMO_JOB_ASSIGNMENTS.filter((ja) => ja.staff_id === staffId);

    if (isSupabaseConfigured) {
      if (!staffProfile) {
        const { data } = await supabase.from('profiles').select('*').eq('id', staffId).maybeSingle();
        if (data) staff = data as Profile;
      }
      if (!jobAssignments) {
        try {
          assignments = await jobService.getStaffJobAssignments(staffId);
        } catch {
          // keep demo/empty
        }
      }
    }

    const scores = scoresFromAssignments(assignments);

    if (isApiConfigured) {
      try {
        const remote = await apiRequest<{
          overallScore: number;
          punctualityScore: number;
          taskCompletionRate: number;
          qualityScore: number;
          efficiencyScore: number;
          analysis: string;
          recommendations: string[];
          strengths: string[];
          areasForImprovement: string[];
        }>('/api/v1/performance/analyze', {
          method: 'POST',
          body: {
            staffId,
            fullName: staff?.full_name,
            position: staff?.position,
            department: staff?.department,
            scores: {
              overallScore: scores.overallScore,
              punctualityScore: scores.punctualityScore,
              completionRate: scores.completionRate,
              avgQuality: scores.avgQuality,
              efficiencyScore: scores.efficiencyScore,
            },
            taskSummaries: assignments.map((ja) => {
              const title = ja.job?.title ?? DEMO_JOBS.find((j) => j.id === ja.job_id)?.title ?? 'Task';
              return `${title}: ${ja.status}${ja.quality_score ? ` (quality: ${ja.quality_score})` : ''}`;
            }),
            preferOpenAi: true,
          },
        });
        return remote;
      } catch {
        // Fall through
      }
    }

    const apiKey = process.env.EXPO_PUBLIC_AI_API_KEY;
    if (apiKey && apiKey !== 'your-openai-api-key' && apiKey.length > 10 && isSupabaseConfigured) {
      try {
        return await this.callAIAnalysis(staff, assignments, scores);
      } catch {
        // Fall through
      }
    }

    return this.generateLocalAnalysis(staff, {
      overallScore: scores.overallScore,
      punctualityScore: scores.punctualityScore,
      completionRate: scores.completionRate,
      avgQuality: scores.avgQuality,
      efficiencyScore: scores.efficiencyScore,
    });
  },

  generateLocalAnalysis(
    staff: Profile | undefined,
    scores: {
      overallScore: number;
      punctualityScore: number;
      completionRate: number;
      avgQuality: number;
      efficiencyScore: number;
    }
  ): AIAnalysisResult {
    const name = staff?.full_name ?? 'Stylist';
    const role = staff?.position || staff?.department || 'the salon floor';
    const { overallScore, punctualityScore, completionRate, avgQuality, efficiencyScore } = scores;

    let analysis = '';
    const strengths: string[] = [];
    const areasForImprovement: string[] = [];
    const recommendations: string[] = [];

    if (overallScore >= 0.9) {
      analysis = `${name} is a standout on ${role}. Clients and chair turns look consistently strong across cuts, color support, and station readiness.`;
      strengths.push(
        'Excellent client-facing finish quality',
        'Reliable for peak booking windows',
        'Keeps stations salon-ready'
      );
      recommendations.push(
        'Feature for premium color or bridal bookings',
        'Pair junior stylists for shadowing on busy Saturdays',
        'Consider lead stylist or educator track'
      );
    } else if (overallScore >= 0.8) {
      analysis = `${name} is a dependable salon contributor on ${role}. Service flow and task completion are solid; a few tweaks could lift rebooking and ticket average.`;
      strengths.push('Steady service completion', 'Good chair-side consistency', 'Trusted for regular clients');
      if (efficiencyScore < 0.85) {
        areasForImprovement.push('Faster transition between guests without rushing finish');
      }
      recommendations.push(
        'Add one retail suggestion per guest',
        'Practice timed blow-dry sets before weekend rushes',
        'Cross-train on a secondary service (color or front desk)'
      );
    } else if (completionRate > 0 || overallScore > 0.4) {
      analysis = `${name} shows potential on ${role}, but salon KPIs need coaching — especially guest flow, finish consistency, or on-time starts.`;
      if (punctualityScore < 0.85) areasForImprovement.push('On-time open / first guest readiness');
      if (completionRate < 0.8) areasForImprovement.push('Closing assigned floor tasks before clock-out');
      if (avgQuality < 0.85) areasForImprovement.push('Finish quality and consultation consistency');
      recommendations.push(
        'Daily huddle check-in with floor lead',
        'Shadow a senior stylist for two peak shifts',
        'Use a closing checklist for sanitize + restock'
      );
    } else {
      analysis = `${name} has limited recorded salon task activity yet. Scores will fill in as they complete assigned shift work.`;
      recommendations.push('Assign clear opening/closing tasks on the next shift');
    }

    if (punctualityScore >= 0.95) strengths.push('Excellent punctuality for openers');
    if (completionRate >= 0.9) strengths.push('High task completion on assigned shift work');
    if (avgQuality >= 0.9) strengths.push('Client-ready finish quality');

    return {
      overallScore,
      punctualityScore,
      taskCompletionRate: completionRate,
      qualityScore: avgQuality,
      efficiencyScore,
      analysis,
      recommendations,
      strengths,
      areasForImprovement,
    };
  },

  async callAIAnalysis(
    staff: Profile | undefined,
    assignments: JobAssignment[],
    scores: Record<string, number>
  ): Promise<AIAnalysisResult> {
    const jobDetails = assignments
      .map((ja) => {
        const title = ja.job?.title ?? DEMO_JOBS.find((j) => j.id === ja.job_id)?.title ?? 'Task';
        return `${title}: ${ja.status}${ja.quality_score ? ` (quality: ${ja.quality_score})` : ''}`;
      })
      .join('\n');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.EXPO_PUBLIC_AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'You are a hair salon workforce coach. Analyze stylist and floor staff performance for a salon (cuts, color, styling, front desk). Respond in JSON with fields: analysis, recommendations (array), strengths (array), areasForImprovement (array). Keep language practical for salon managers.',
          },
          {
            role: 'user',
            content: `Analyze salon performance for ${staff?.full_name} (${staff?.position ?? 'stylist'} / ${staff?.department ?? 'salon floor'}):\nScores: ${JSON.stringify(scores)}\nAssigned tasks:\n${jobDetails}`,
          },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);

    return {
      overallScore: scores.overallScore,
      punctualityScore: scores.punctualityScore,
      taskCompletionRate: scores.completionRate,
      qualityScore: scores.avgQuality,
      efficiencyScore: scores.efficiencyScore,
      analysis: parsed.analysis,
      recommendations: parsed.recommendations,
      strengths: parsed.strengths,
      areasForImprovement: parsed.areasForImprovement,
    };
  },
};
