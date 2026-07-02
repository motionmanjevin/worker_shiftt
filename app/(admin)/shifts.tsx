import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader, ChipRow } from '@/components/ui/GlassHeader';
import { ShiftCard } from '@/components/ui/ShiftCard';
import { ShiftOverviewPanel } from '@/components/ui/ShiftOverviewPanel';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassInput } from '@/components/ui/GlassInput';
import { LoadingSpinner, EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { useAuthStore } from '@/stores/authStore';
import { shiftService } from '@/services/shiftService';
import { staffService } from '@/services/staffService';
import { Profile, Shift, ShiftOverview } from '@/types';
import { SALON_TASK_PRESETS } from '@/data/salon';
import { colors, fonts, spacing, borderRadius, shadows } from '@/theme';

type Filter = 'upcoming' | 'active' | 'past';

type AssigneeDraft = {
  staff_id: string;
  task_titles: string[];
};

function combineDateAndTime(date: Date, time: Date): Date {
  const d = new Date(date);
  d.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return d;
}

function defaultStart(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

function defaultEnd(): Date {
  const d = defaultStart();
  d.setHours(17, 0, 0, 0);
  return d;
}

export default function AdminShiftsScreen() {
  const { company, user } = useAuthStore();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Shift | null>(null);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overview, setOverview] = useState<ShiftOverview | null>(null);

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [shiftDate, setShiftDate] = useState(defaultStart);
  const [startTime, setStartTime] = useState(defaultStart);
  const [endTime, setEndTime] = useState(defaultEnd);
  const [picker, setPicker] = useState<'date' | 'start' | 'end' | null>(null);
  const [assignees, setAssignees] = useState<AssigneeDraft[]>([]);
  const [formError, setFormError] = useState('');

  const loadShifts = useCallback(async () => {
    if (!company) return;
    try {
      const [shiftData, staffData] = await Promise.all([
        shiftService.getShifts(company.id),
        staffService.getStaff(company.id),
      ]);
      setShifts(shiftData);
      setStaff(staffData.filter((s) => s.is_active));
    } catch (e) {
      console.warn('Load shifts failed', e);
    } finally {
      setLoading(false);
    }
  }, [company, user?.id]);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setLocation('');
    setNotes('');
    setShiftDate(defaultStart());
    setStartTime(defaultStart());
    setEndTime(defaultEnd());
    setAssignees([]);
    setFormError('');
    setEditorOpen(true);
  };

  const openOverview = async (shift: Shift) => {
    setOverviewOpen(true);
    setOverviewLoading(true);
    setOverview(null);
    try {
      const data = await shiftService.getShiftOverview(shift.id);
      setOverview(data);
    } catch (e) {
      console.warn('Shift overview failed', e);
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  };

  const openEdit = async (shift: Shift) => {
    setOverviewOpen(false);
    setEditing(shift);
    setTitle(shift.title);
    setLocation(shift.location ?? '');
    setNotes(shift.notes ?? '');
    const start = new Date(shift.start_time);
    const end = new Date(shift.end_time);
    setShiftDate(start);
    setStartTime(start);
    setEndTime(end);
    setFormError('');
    setEditorOpen(true);

    const drafts: AssigneeDraft[] = [];
    for (const a of shift.assignments ?? []) {
      try {
        const jobs = await (
          await import('@/services/jobService')
        ).jobService.getStaffJobAssignments(a.staff_id, a.id);
        drafts.push({
          staff_id: a.staff_id,
          task_titles: jobs.map((j) => j.job?.title).filter(Boolean) as string[],
        });
      } catch {
        drafts.push({ staff_id: a.staff_id, task_titles: [] });
      }
    }
    setAssignees(drafts);
  };

  const openEditFromOverview = () => {
    if (!overview?.shift) return;
    void openEdit(overview.shift);
  };

  const toggleStaff = (staffId: string) => {
    setAssignees((prev) => {
      const exists = prev.find((a) => a.staff_id === staffId);
      if (exists) return prev.filter((a) => a.staff_id !== staffId);
      return [...prev, { staff_id: staffId, task_titles: [] }];
    });
  };

  const toggleTask = (staffId: string, taskTitle: string) => {
    setAssignees((prev) =>
      prev.map((a) => {
        if (a.staff_id !== staffId) return a;
        const has = a.task_titles.includes(taskTitle);
        return {
          ...a,
          task_titles: has
            ? a.task_titles.filter((t) => t !== taskTitle)
            : [...a.task_titles, taskTitle],
        };
      })
    );
  };

  const onPickerValueChange = (_event: unknown, value: Date) => {
    if (Platform.OS === 'android') setPicker(null);
    if (picker === 'date') setShiftDate(value);
    if (picker === 'start') setStartTime(value);
    if (picker === 'end') setEndTime(value);
  };

  const onPickerDismiss = () => {
    setPicker(null);
  };

  const handleSave = async () => {
    if (!company || !title.trim()) {
      setFormError('Shift title is required.');
      return;
    }
    const start = combineDateAndTime(shiftDate, startTime);
    const end = combineDateAndTime(shiftDate, endTime);
    if (end <= start) {
      setFormError('End time must be after start time.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        company_id: company.id,
        title: title.trim(),
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        min_staff: Math.max(1, assignees.length || 1),
        max_staff: Math.max(assignees.length, 4),
        created_by: user?.id,
        assignees: assignees.map((a) => ({
          staff_id: a.staff_id,
          task_titles: a.task_titles,
        })),
      };

      if (editing) {
        await shiftService.updateShift(editing.id, payload);
      } else {
        await shiftService.createShift(payload);
      }
      setEditorOpen(false);
      await loadShifts();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save shift.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(
    () =>
      shifts.filter((s) => {
        if (filter === 'active') return s.status === 'in_progress';
        if (filter === 'past') return s.status === 'completed' || s.status === 'cancelled';
        return s.status === 'scheduled' || s.status === 'in_progress';
      }),
    [shifts, filter]
  );

  if (loading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer onRefresh={loadShifts}>
      <GlassHeader
        title="Shifts"
        rightAction={
          <Pressable onPress={openCreate} style={styles.addButton} hitSlop={8}>
            <Ionicons name="add" size={22} color={colors.grey700} />
          </Pressable>
        }
      />

      <View style={styles.chipWrap}>
        <ChipRow<Filter>
          options={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'active', label: 'Live' },
            { value: 'past', label: 'Past' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No shifts"
          description={
            filter === 'past'
              ? 'Completed shifts will appear here.'
              : 'Tap + to schedule a salon shift with staff and tasks.'
          }
        />
      ) : (
        filtered.map((shift, i) => (
          <FadeIn key={shift.id} delay={i * 40}>
            <ShiftCard
              shift={shift}
              onPress={() => openOverview(shift)}
            />
            {(shift.assignments?.length ?? 0) > 0 && (
              <Text style={styles.assignMeta}>
                {shift.assignments!.length} assigned · tap for overview
                {shift.location ? ` · ${shift.location}` : ''}
              </Text>
            )}
          </FadeIn>
        ))
      )}

      <ShiftOverviewPanel
        visible={overviewOpen}
        overview={overview}
        loading={overviewLoading}
        onClose={() => setOverviewOpen(false)}
        onEdit={openEditFromOverview}
      />

      <Modal visible={editorOpen} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setEditorOpen(false)} hitSlop={8}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </Pressable>
            <Text style={styles.modalTitle}>{editing ? 'Edit shift' : 'New shift'}</Text>
            <View style={{ width: 56 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <GlassInput
              label="Title"
              placeholder="Saturday floor · Color day"
              value={title}
              onChangeText={setTitle}
            />
            <GlassInput
              label="Station / location"
              placeholder="Main floor, Color bar…"
              value={location}
              onChangeText={setLocation}
            />
            <GlassInput
              label="Notes"
              placeholder="Peak bookings after 1pm"
              value={notes}
              onChangeText={setNotes}
            />

            <Text style={styles.sectionLabel}>When</Text>
            <Pressable style={styles.timeRow} onPress={() => setPicker('date')}>
              <Text style={styles.timeLabel}>Date</Text>
              <Text style={styles.timeValue}>{shiftDate.toLocaleDateString()}</Text>
            </Pressable>
            <Pressable style={styles.timeRow} onPress={() => setPicker('start')}>
              <Text style={styles.timeLabel}>Start</Text>
              <Text style={styles.timeValue}>
                {startTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </Text>
            </Pressable>
            <Pressable style={styles.timeRow} onPress={() => setPicker('end')}>
              <Text style={styles.timeLabel}>End</Text>
              <Text style={styles.timeValue}>
                {endTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </Text>
            </Pressable>

            {picker && (
              <DateTimePicker
                value={picker === 'date' ? shiftDate : picker === 'start' ? startTime : endTime}
                mode={picker === 'date' ? 'date' : 'time'}
                onValueChange={onPickerValueChange}
                onDismiss={onPickerDismiss}
              />
            )}

            <Text style={styles.sectionLabel}>Assign stylists</Text>
            {staff.length === 0 ? (
              <Text style={styles.hint}>Add staff from Team first, then assign them here.</Text>
            ) : (
              staff.map((member) => {
                const selected = assignees.find((a) => a.staff_id === member.id);
                return (
                  <View key={member.id} style={styles.staffBlock}>
                    <Pressable style={styles.staffRow} onPress={() => toggleStaff(member.id)}>
                      <Ionicons
                        name={selected ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={selected ? colors.primary : colors.grey400}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.staffName}>{member.full_name}</Text>
                        <Text style={styles.staffMeta}>
                          {[member.position, member.department].filter(Boolean).join(' · ') ||
                            'Stylist'}
                        </Text>
                      </View>
                    </Pressable>
                    {selected && (
                      <View style={styles.taskWrap}>
                        <Text style={styles.taskLabel}>Tasks for this shift</Text>
                        <View style={styles.taskChips}>
                          {SALON_TASK_PRESETS.map((task) => {
                            const on = selected.task_titles.includes(task.title);
                            return (
                              <Pressable
                                key={task.title}
                                onPress={() => toggleTask(member.id, task.title)}
                                style={[styles.taskChip, on && styles.taskChipOn]}
                              >
                                <Text style={[styles.taskChipText, on && styles.taskChipTextOn]}>
                                  {task.title}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    )}
                  </View>
                );
              })
            )}

            {formError ? <Text style={styles.error}>{formError}</Text> : null}

            <GlassButton
              title={editing ? 'Save changes' : 'Create shift'}
              onPress={handleSave}
              loading={saving}
              fullWidth
              variant="dark"
              style={{ marginTop: 16 }}
            />
            {editing && (
              <GlassButton
                title="Close editor"
                onPress={() => setEditorOpen(false)}
                fullWidth
                variant="secondary"
                style={{ marginTop: 10 }}
              />
            )}
          </ScrollView>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.grey200,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  chipWrap: { marginBottom: spacing.lg },
  assignMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: -8,
    marginBottom: 14,
    marginLeft: 4,
  },
  modal: { flex: 1, backgroundColor: colors.white },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  modalCancel: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.primary,
    width: 56,
  },
  modalTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 17,
    color: colors.text.primary,
  },
  modalScroll: { padding: 16, paddingBottom: 48 },
  sectionLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text.primary,
    marginTop: 8,
    marginBottom: 10,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  timeLabel: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text.secondary,
  },
  timeValue: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: 12,
  },
  staffBlock: {
    marginBottom: 12,
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 12,
  },
  staffRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  staffName: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  staffMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  taskWrap: { marginTop: 12 },
  taskLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: 8,
  },
  taskChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  taskChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.grey200,
  },
  taskChipOn: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  taskChipText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  taskChipTextOn: { color: colors.primary },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginTop: 8,
  },
});
