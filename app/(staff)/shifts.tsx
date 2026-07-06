import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { ShiftCard } from '@/components/ui/ShiftCard';
import { LoadingSpinner, EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { useAuthStore } from '@/stores/authStore';
import { shiftService } from '@/services/shiftService';
import { ShiftAssignment } from '@/types';

export default function StaffShiftsScreen() {
  const { user } = useAuthStore();
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) return;
    const data = await shiftService.getStaffShifts(user.id);
    setAssignments(data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );

  return (
    <ScreenContainer onRefresh={loadData}>
      <GlassHeader title="My shifts" />

      {assignments.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No shifts scheduled"
          description="Shifts assigned to you will appear here."
        />
      ) : (
        assignments.map((a, i) =>
          a.shift ? (
            <FadeIn key={a.id} delay={i * 40}>
              <ShiftCard shift={a.shift} assignment={a} />
            </FadeIn>
          ) : null
        )
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({});
