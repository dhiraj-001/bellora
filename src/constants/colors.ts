export interface BelloraTheme {
  isDark: boolean;
  background: string;
  secondaryBackground: string;
  cardBackground: string;
  cardBackgroundSolid: string;
  glassBorder: string;
  primaryAccent: string;
  secondaryAccent: string;
  highlight: string;
  primaryText: string;
  secondaryText: string;
  mutedText: string;
  danger: string;
  success: string;
  tabBarBackground: string;
  inputBackground: string;
  overlay: string;
  gradientTop: string;
  gradientBottom: string;
}

export const DARK_THEME: BelloraTheme = {
  isDark: true,
  background: '#0B1020',
  secondaryBackground: '#151A30',
  cardBackground: 'rgba(255, 255, 255, 0.07)',
  cardBackgroundSolid: '#171D34',
  glassBorder: 'rgba(255, 255, 255, 0.13)',
  primaryAccent: '#A78BFA',
  secondaryAccent: '#72D6C3',
  highlight: '#FFC978',
  primaryText: '#F8F7FF',
  secondaryText: '#A6A8BC',
  mutedText: '#6F728A',
  danger: '#F87171',
  success: '#72D6C3',
  tabBarBackground: 'rgba(15, 21, 41, 0.92)',
  inputBackground: 'rgba(255, 255, 255, 0.06)',
  overlay: 'rgba(5, 8, 18, 0.72)',
  gradientTop: '#161C38',
  gradientBottom: '#0B1020',
};

export const LIGHT_THEME: BelloraTheme = {
  isDark: false,
  background: '#F6F5FB',
  secondaryBackground: '#ECEAF6',
  cardBackground: '#FFFFFF',
  cardBackgroundSolid: '#FFFFFF',
  glassBorder: 'rgba(25, 25, 42, 0.08)',
  primaryAccent: '#7965D8',
  secondaryAccent: '#319D91',
  highlight: '#E59A2B',
  primaryText: '#19192A',
  secondaryText: '#77778D',
  mutedText: '#9D9DB0',
  danger: '#DC2626',
  success: '#319D91',
  tabBarBackground: 'rgba(255, 255, 255, 0.94)',
  inputBackground: '#F0EFF7',
  overlay: 'rgba(25, 25, 42, 0.45)',
  gradientTop: '#EDEAF8',
  gradientBottom: '#F6F5FB',
};

