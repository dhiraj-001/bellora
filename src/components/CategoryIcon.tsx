import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Briefcase,
  CalendarHeart,
  HeartPulse,
  Pill,
  Receipt,
  Sparkles,
  Sun,
  User,
} from 'lucide-react-native';
import { CATEGORY_MAP } from '../constants/categories';
import { useTheme } from '../hooks/useTheme';
import { ReminderCategory } from '../types/reminder';

interface CategoryIconProps {
  category: ReminderCategory;
  size?: number;
  boxSize?: number;
}

export function CategoryIcon({
  category,
  size = 18,
  boxSize = 36,
}: CategoryIconProps) {
  const { theme } = useTheme();
  const meta = CATEGORY_MAP[category] ?? CATEGORY_MAP.other;
  const color = theme.isDark ? meta.colorDark : meta.colorLight;
  const bg = theme.isDark ? meta.bgDark : meta.bgLight;

  const renderIcon = () => {
    switch (meta.iconName) {
      case 'Pill':
        return <Pill size={size} color={color} strokeWidth={2} />;
      case 'Sun':
        return <Sun size={size} color={color} strokeWidth={2} />;
      case 'User':
        return <User size={size} color={color} strokeWidth={2} />;
      case 'HeartPulse':
        return <HeartPulse size={size} color={color} strokeWidth={2} />;
      case 'Briefcase':
        return <Briefcase size={size} color={color} strokeWidth={2} />;
      case 'Receipt':
        return <Receipt size={size} color={color} strokeWidth={2} />;
      case 'CalendarHeart':
        return <CalendarHeart size={size} color={color} strokeWidth={2} />;
      case 'Sparkles':
      default:
        return <Sparkles size={size} color={color} strokeWidth={2} />;
    }
  };

  return (
    <View
      style={[
        styles.box,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: boxSize * 0.34,
          backgroundColor: bg,
        },
      ]}
    >
      {renderIcon()}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

