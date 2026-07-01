/** Hair salon–oriented defaults for shifts, tasks, and AI copy. */

export const SALON_SHIFT_CATEGORIES = [
  { id: 'all', label: 'All', icon: 'grid-outline' as const },
  { id: 'cut', label: 'Cuts', icon: 'cut-outline' as const },
  { id: 'color', label: 'Color', icon: 'color-palette-outline' as const },
  { id: 'style', label: 'Styling', icon: 'sparkles-outline' as const },
  { id: 'front', label: 'Front desk', icon: 'desktop-outline' as const },
];

export const SALON_TASK_PRESETS = [
  { title: 'Client check-in', category: 'Front desk', duration: 15 },
  { title: 'Haircut', category: 'Cuts', duration: 45 },
  { title: 'Color / highlights', category: 'Color', duration: 90 },
  { title: 'Blow-dry & style', category: 'Styling', duration: 40 },
  { title: 'Wash & prep', category: 'Styling', duration: 20 },
  { title: 'Sanitize stations', category: 'Ops', duration: 20 },
  { title: 'Restock products', category: 'Ops', duration: 25 },
  { title: 'Closing checklist', category: 'Ops', duration: 30 },
] as const;

export const SALON_SKILL_HINTS: Record<string, string[]> = {
  cut: ['Haircut', 'Clippers', 'Scissor cut', 'Fade'],
  color: ['Color', 'Highlights', 'Balayage', 'Toner'],
  style: ['Blow-dry', 'Styling', 'Updo', 'Extensions'],
  front: ['Reception', 'Booking', 'POS', 'Client care'],
};
