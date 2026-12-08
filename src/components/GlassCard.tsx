import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../hooks/useTheme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  useBlur?: boolean;
  intensity?: number;
  borderRadius?: number;
}

export function GlassCard({
  children,
  style,
  useBlur = false,
  intensity = 28,
  borderRadius = 20,
}: GlassCardProps) {
  const { theme } = useTheme();
  const canBlur = useBlur && theme.isDark && Platform.OS === 'ios';

  return (
    <View
      style={[
        styles.container,
        {
          borderRadius,
          borderColor: theme.glassBorder,
          backgroundColor: canBlur ? 'transparent' : theme.cardBackground,
          shadowColor: theme.isDark ? '#000000' : '#4C437A',
          shadowOpacity: theme.isDark ? 0.25 : 0.06,
        },
        style,
      ]}
    >
      {canBlur ? (
        <BlurView
          intensity={intensity}
          tint="dark"
          style={[StyleSheet.absoluteFill, { borderRadius }]}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 2,
  },
});
