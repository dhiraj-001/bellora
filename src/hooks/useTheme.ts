import { useBellora } from '../context/BelloraContext';

export function useTheme() {
  const { theme, settings, updateSetting } = useBellora();
  return {
    theme,
    themeMode: settings.themeMode,
    setThemeMode: (mode: 'system' | 'dark' | 'light') => updateSetting('themeMode', mode),
  };
}

