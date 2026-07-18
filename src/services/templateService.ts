import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { ShiftTemplate, ShiftTemplatePreset, CreateShiftInput } from '@/types';
import { INDUSTRY_TEMPLATE_PACKS } from '@/data/industryTemplates';
import { shiftService } from '@/services/shiftService';

function normalizeTime(t: string): string {
  // DB TIME may come back as HH:MM:SS
  return t.slice(0, 5);
}

function mapRow(row: Record<string, unknown>): ShiftTemplate {
  return {
    id: row.id as string,
    company_id: row.company_id as string,
    name: row.name as string,
    start_time: normalizeTime(String(row.start_time)),
    end_time: normalizeTime(String(row.end_time)),
    break_duration: (row.break_duration as number) ?? 30,
    color: (row.color as string) ?? '#4A9EFF',
    days_of_week: (row.days_of_week as number[]) ?? [1, 2, 3, 4, 5],
    created_at: (row.created_at as string) ?? new Date().toISOString(),
  };
}

const demoTemplates: ShiftTemplate[] = [];

export const templateService = {
  getIndustryPacks() {
    return INDUSTRY_TEMPLATE_PACKS;
  },

  async list(companyId: string): Promise<ShiftTemplate[]> {
    if (!isSupabaseConfigured) {
      return demoTemplates.filter((t) => t.company_id === companyId);
    }
    const { data, error } = await supabase
      .from('shift_templates')
      .select('*')
      .eq('company_id', companyId)
      .order('name');
    if (error) throw error;
    return (data ?? []).map((r) => mapRow(r as Record<string, unknown>));
  },

  async createFromPreset(companyId: string, preset: ShiftTemplatePreset): Promise<ShiftTemplate> {
    if (!isSupabaseConfigured) {
      const created: ShiftTemplate = {
        id: `tpl-${Date.now()}`,
        company_id: companyId,
        name: preset.name,
        start_time: preset.start_time,
        end_time: preset.end_time,
        break_duration: preset.break_duration,
        color: preset.color,
        days_of_week: preset.days_of_week,
        created_at: new Date().toISOString(),
        description: preset.description,
        min_staff: preset.min_staff,
        max_staff: preset.max_staff,
        suggested_tasks: preset.suggested_tasks,
        industry: preset.industry,
      };
      demoTemplates.push(created);
      return created;
    }

    const { data, error } = await supabase
      .from('shift_templates')
      .insert({
        company_id: companyId,
        name: preset.name,
        start_time: preset.start_time,
        end_time: preset.end_time,
        break_duration: preset.break_duration,
        color: preset.color,
        days_of_week: preset.days_of_week,
      })
      .select()
      .single();
    if (error) throw error;
    return mapRow(data as Record<string, unknown>);
  },

  async createManyFromPresets(
    companyId: string,
    presets: ShiftTemplatePreset[]
  ): Promise<number> {
    let n = 0;
    for (const p of presets) {
      try {
        await this.createFromPreset(companyId, p);
        n += 1;
      } catch {
        // skip duplicates / RLS issues one-by-one
      }
    }
    return n;
  },

  async update(
    id: string,
    patch: Partial<Pick<ShiftTemplate, 'name' | 'start_time' | 'end_time' | 'break_duration' | 'color' | 'days_of_week'>>
  ): Promise<ShiftTemplate> {
    if (!isSupabaseConfigured) {
      const i = demoTemplates.findIndex((t) => t.id === id);
      if (i < 0) throw new Error('Template not found');
      demoTemplates[i] = { ...demoTemplates[i], ...patch };
      return demoTemplates[i];
    }
    const { data, error } = await supabase
      .from('shift_templates')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return mapRow(data as Record<string, unknown>);
  },

  async remove(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const i = demoTemplates.findIndex((t) => t.id === id);
      if (i >= 0) demoTemplates.splice(i, 1);
      return;
    }
    const { error } = await supabase.from('shift_templates').delete().eq('id', id);
    if (error) throw error;
  },

  /** Create a concrete shift on a given date from a template */
  async applyToDate(
    companyId: string,
    template: ShiftTemplate,
    dateIso: string,
    createdBy?: string,
    taskTitles?: string[]
  ) {
    const day = dateIso.slice(0, 10);
    const start = new Date(`${day}T${template.start_time}:00`);
    let end = new Date(`${day}T${template.end_time}:00`);
    if (end <= start) end = new Date(end.getTime() + 24 * 3600000);

    const input: CreateShiftInput = {
      company_id: companyId,
      title: template.name,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      break_duration: template.break_duration,
      min_staff: template.min_staff ?? 1,
      max_staff: template.max_staff ?? 4,
      color: template.color,
      created_by: createdBy,
      notes: template.description,
      assignees: taskTitles?.length
        ? undefined
        : undefined,
    };

    // If suggested tasks exist on enriched template, create unassigned? Skip — admin assigns later.
    void taskTitles;
    return shiftService.createShift(input);
  },
};
