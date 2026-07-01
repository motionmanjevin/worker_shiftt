import { ImageSourcePropType } from 'react-native';
import { parseISO } from 'date-fns';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening';

const IMAGES: Record<TimeOfDay, ImageSourcePropType> = {
  morning: require('../../assets/shift-morning.png'),
  afternoon: require('../../assets/shift-afternoon.png'),
  evening: require('../../assets/shift-evening.png'),
};

/** Morning before 12, afternoon 12–16:59, evening from 17:00 */
export function getTimeOfDay(date: string | Date): TimeOfDay {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const hour = d.getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export function getTimeOfDayImage(date: string | Date): ImageSourcePropType {
  return IMAGES[getTimeOfDay(date)];
}

export function getTimeOfDayLabel(period: TimeOfDay): string {
  switch (period) {
    case 'morning':
      return 'Morning';
    case 'afternoon':
      return 'Afternoon';
    case 'evening':
      return 'Evening';
  }
}
