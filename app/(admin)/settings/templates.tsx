import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader, ChipRow } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LoadingSpinner, EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/authStore';
import { templateService } from '@/services/templateService';
import { findIndustryPack, formatDaysOfWeek, INDUSTRY_TEMPLATE_PACKS } from '@/data/industryTemplates';
import { IndustryTemplatePack, ShiftTemplate, ShiftTemplatePreset } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';

type Tab = 'saved' | 'browse';

export default function ShiftTemplatesScreen() {
  const { company, user } = useAuthStore();
  const [tab, setTab] = useState<Tab>('saved');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [packId, setPackId] = useState(
    () => findIndustryPack(company?.industry)?.id ?? INDUSTRY_TEMPLATE_PACKS[0].id
  );

  const load = useCallback(async () => {
    if (!company) return;
    try {
      setTemplates(await templateService.list(company.id));
    } catch (e) {
      console.warn('Templates load failed', e);
    } finally {
      setLoading(false);
    }
  }, [company]);

  useEffect(() => {
    load();
  }, [load]);

  const pack = INDUSTRY_TEMPLATE_PACKS.find((p) => p.id === packId) ?? INDUSTRY_TEMPLATE_PACKS[0];

  const addPreset = async (preset: ShiftTemplatePreset) => {
    if (!company) return;
    setSaving(true);
    try {
      await templateService.createFromPreset(company.id, preset);
      await load();
      Alert.alert('Added', `“${preset.name}” saved to your templates.`);
    } catch (e) {
      Alert.alert('Could not add', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  const addPack = async (p: IndustryTemplatePack) => {
    if (!company) return;
    setSaving(true);
    try {
      const n = await templateService.createManyFromPresets(company.id, p.templates);
      await load();
      setTab('saved');
      Alert.alert('Industry pack added', `${n} templates from ${p.name} are ready to use.`);
    } catch (e) {
      Alert.alert('Could not add pack', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = (tpl: ShiftTemplate) => {
    Alert.alert('Delete template?', tpl.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await templateService.remove(tpl.id);
            await load();
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  const applyTomorrow = async (tpl: ShiftTemplate) => {
    if (!company) return;
    const d = new Date();
    d.setDate(d.getDate() + 1);
    setSaving(true);
    try {
      await templateService.applyToDate(company.id, tpl, d.toISOString(), user?.id);
      Alert.alert('Shift created', `“${tpl.name}” scheduled for tomorrow. Review it under Shifts.`);
    } catch (e) {
      Alert.alert('Could not create shift', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer scrollable={false}>
        <GlassHeader title="Shift templates" onBack={() => router.back()} />
        <LoadingSpinner />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer onRefresh={load}>
      <GlassHeader title="Shift templates" onBack={() => router.back()} />

      <View style={styles.chipWrap}>
        <ChipRow<Tab>
          options={[
            { value: 'saved', label: `Saved · ${templates.length}` },
            { value: 'browse', label: 'Industry packs' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'saved' ? (
        templates.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title="No templates yet"
            description="Browse industry packs and add the shifts that match your business."
          />
        ) : (
          templates.map((tpl) => (
            <View key={tpl.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.swatch, { backgroundColor: tpl.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{tpl.name}</Text>
                  <Text style={styles.cardMeta}>
                    {tpl.start_time} – {tpl.end_time} · {tpl.break_duration}m break
                  </Text>
                  <Text style={styles.cardDays}>{formatDaysOfWeek(tpl.days_of_week)}</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <GlassButton
                  title="Schedule tomorrow"
                  onPress={() => applyTomorrow(tpl)}
                  loading={saving}
                  variant="dark"
                  style={{ flex: 1 }}
                />
                <Pressable onPress={() => remove(tpl)} style={styles.iconBtn} hitSlop={8}>
                  <Ionicons name="trash-outline" size={20} color={colors.error} />
                </Pressable>
              </View>
            </View>
          ))
        )
      ) : (
        <>
          <Text style={styles.hint}>
            Pick an industry, then add individual templates or the whole pack to your company.
          </Text>
          <ScrollPacks packId={packId} onSelect={setPackId} />
          <SectionHeader title={pack.name} />
          <Text style={styles.packDesc}>{pack.description}</Text>
          <GlassButton
            title={`Add all ${pack.templates.length} templates`}
            onPress={() => addPack(pack)}
            loading={saving}
            fullWidth
            variant="dark"
            style={{ marginBottom: 16 }}
          />
          {pack.templates.map((preset) => (
            <View key={preset.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.swatch, { backgroundColor: preset.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{preset.name}</Text>
                  <Text style={styles.cardMeta}>
                    {preset.start_time} – {preset.end_time} · {formatDaysOfWeek(preset.days_of_week)}
                  </Text>
                  <Text style={styles.packDesc}>{preset.description}</Text>
                  <Text style={styles.staffLine}>
                    {preset.min_staff}–{preset.max_staff} staff · {preset.break_duration}m break
                  </Text>
                  <View style={styles.taskRow}>
                    {preset.suggested_tasks.slice(0, 3).map((task) => (
                      <Badge key={task} label={task} variant="info" />
                    ))}
                  </View>
                </View>
              </View>
              <GlassButton
                title="Add to saved"
                onPress={() => addPreset(preset)}
                loading={saving}
                fullWidth
                variant="outline"
                style={{ marginTop: 12 }}
              />
            </View>
          ))}
        </>
      )}
    </ScreenContainer>
  );
}

function ScrollPacks({
  packId,
  onSelect,
}: {
  packId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.packGrid}>
      {INDUSTRY_TEMPLATE_PACKS.map((p) => {
        const active = p.id === packId;
        return (
          <Pressable
            key={p.id}
            onPress={() => onSelect(p.id)}
            style={[styles.packChip, active && styles.packChipActive]}
          >
            <Ionicons
              name={(p.icon as keyof typeof Ionicons.glyphMap) || 'briefcase-outline'}
              size={18}
              color={active ? colors.white : colors.grey700}
            />
            <Text style={[styles.packChipText, active && styles.packChipTextActive]} numberOfLines={1}>
              {p.name.split('/')[0].trim()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chipWrap: { marginBottom: spacing.lg },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  packGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.xl,
  },
  packChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.offWhite,
    maxWidth: '48%',
  },
  packChipActive: { backgroundColor: colors.grey700 },
  packChipText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.primary,
    flexShrink: 1,
  },
  packChipTextActive: { color: colors.white },
  packDesc: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: spacing.md,
    lineHeight: 19,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.white,
  },
  cardTop: { flexDirection: 'row', gap: 12 },
  swatch: { width: 14, borderRadius: 4, alignSelf: 'stretch', minHeight: 48 },
  cardTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  cardMeta: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
    marginTop: 2,
  },
  cardDays: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  staffLine: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 6,
  },
  taskRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.grey200,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
