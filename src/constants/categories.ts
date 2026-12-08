import { ReminderCategory } from '../types/reminder';

export interface CategoryMeta {
  id: ReminderCategory;
  label: string;
  colorDark: string;
  colorLight: string;
  bgDark: string;
  bgLight: string;
  iconName:
    | 'Pill'
    | 'Sun'
    | 'User'
    | 'HeartPulse'
    | 'Briefcase'
    | 'Receipt'
    | 'CalendarHeart'
    | 'Sparkles';
  defaultRepeat: 'daily' | 'once';
  placeholderTitle: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'medicine',
    label: 'Medicine',
    colorDark: '#72D6C3',
    colorLight: '#288C80',
    bgDark: 'rgba(114, 214, 195, 0.14)',
    bgLight: 'rgba(49, 157, 145, 0.12)',
    iconName: 'Pill',
    defaultRepeat: 'daily',
    placeholderTitle: 'e.g., Vitamin D',
  },
  {
    id: 'daily',
    label: 'Daily',
    colorDark: '#FFC978',
    colorLight: '#C98218',
    bgDark: 'rgba(255, 201, 120, 0.14)',
    bgLight: 'rgba(229, 154, 43, 0.12)',
    iconName: 'Sun',
    defaultRepeat: 'daily',
    placeholderTitle: 'e.g., Drink water',
  },
  {
    id: 'personal',
    label: 'Personal',
    colorDark: '#A78BFA',
    colorLight: '#7965D8',
    bgDark: 'rgba(167, 139, 250, 0.14)',
    bgLight: 'rgba(121, 101, 216, 0.12)',
    iconName: 'User',
    defaultRepeat: 'once',
    placeholderTitle: 'e.g., Call Mom',
  },
  {
    id: 'health',
    label: 'Health',
    colorDark: '#F472B6',
    colorLight: '#DB2777',
    bgDark: 'rgba(244, 114, 182, 0.14)',
    bgLight: 'rgba(219, 39, 119, 0.12)',
    iconName: 'HeartPulse',
    defaultRepeat: 'daily',
    placeholderTitle: 'e.g., Evening walk',
  },
  {
    id: 'work',
    label: 'Work',
    colorDark: '#60A5FA',
    colorLight: '#2563EB',
    bgDark: 'rgba(96, 165, 250, 0.14)',
    bgLight: 'rgba(37, 99, 235, 0.12)',
    iconName: 'Briefcase',
    defaultRepeat: 'once',
    placeholderTitle: 'e.g., Weekly standup',
  },
  {
    id: 'bills',
    label: 'Bills',
    colorDark: '#FBBF24',
    colorLight: '#B45309',
    bgDark: 'rgba(251, 191, 36, 0.14)',
    bgLight: 'rgba(180, 83, 9, 0.12)',
    iconName: 'Receipt',
    defaultRepeat: 'once',
    placeholderTitle: 'e.g., Rent payment',
  },
  {
    id: 'events',
    label: 'Events',
    colorDark: '#C084FC',
    colorLight: '#7E22CE',
    bgDark: 'rgba(192, 132, 252, 0.14)',
    bgLight: 'rgba(126, 34, 206, 0.12)',
    iconName: 'CalendarHeart',
    defaultRepeat: 'once',
    placeholderTitle: 'e.g., Mom’s Birthday',
  },
  {
    id: 'other',
    label: 'Other',
    colorDark: '#94A3B8',
    colorLight: '#475569',
    bgDark: 'rgba(148, 163, 184, 0.14)',
    bgLight: 'rgba(71, 85, 105, 0.12)',
    iconName: 'Sparkles',
    defaultRepeat: 'once',
    placeholderTitle: 'e.g., Water the plants',
  },
];

export const CATEGORY_MAP: Record<ReminderCategory, CategoryMeta> =
  CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    },
    {} as Record<ReminderCategory, CategoryMeta>
  );

