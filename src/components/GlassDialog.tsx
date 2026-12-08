import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AlertTriangle, BellOff, CheckCircle2, Info, Trash2 } from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';

export type DialogTone = 'info' | 'warning' | 'danger' | 'success';

export interface DialogAction {
  label: string;
  variant?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface GlassDialogProps {
  visible: boolean;
  title: string;
  message: string;
  tone?: DialogTone;
  actions?: DialogAction[];
  onClose: () => void;
}

export function GlassDialog({
  visible,
  title,
  message,
  tone = 'info',
  actions,
  onClose,
}: GlassDialogProps) {
  const { theme } = useTheme();
  const [rendered, setRendered] = useState(visible);

  const backdropOpacity = useSharedValue(0);
  const scale = useSharedValue(0.92);
  const contentOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.value = withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.cubic),
      });
      contentOpacity.value = withTiming(1, { duration: 180 });
      scale.value = withSpring(1, {
        damping: 20,
        stiffness: 280,
        mass: 0.8,
      });
    } else if (rendered) {
      backdropOpacity.value = withTiming(0, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
      contentOpacity.value = withTiming(0, { duration: 140 });
      scale.value = withTiming(
        0.92,
        { duration: 160, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(setRendered)(false);
          }
        }
      );
    }
  }, [visible, rendered, backdropOpacity, scale, contentOpacity]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!rendered) {
    return null;
  }

  const toneColor =
    tone === 'danger'
      ? theme.danger
      : tone === 'warning'
      ? theme.highlight
      : tone === 'success'
      ? theme.secondaryAccent
      : theme.primaryAccent;

  const toneBg =
    tone === 'danger'
      ? 'rgba(248, 113, 113, 0.14)'
      : tone === 'warning'
      ? 'rgba(255, 201, 120, 0.16)'
      : tone === 'success'
      ? 'rgba(114, 214, 195, 0.16)'
      : 'rgba(167, 139, 250, 0.16)';

  const renderIcon = () => {
    switch (tone) {
      case 'danger':
        return <Trash2 size={22} color={toneColor} />;
      case 'warning':
        return <AlertTriangle size={22} color={toneColor} />;
      case 'success':
        return <CheckCircle2 size={22} color={toneColor} />;
      case 'info':
      default:
        return title.toLowerCase().includes('notification') ? (
          <BellOff size={22} color={toneColor} />
        ) : (
          <Info size={22} color={toneColor} />
        );
    }
  };

  const resolvedActions: DialogAction[] =
    actions && actions.length > 0 ? actions : [{ label: 'OK', variant: 'default' }];

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable
            style={[styles.backdrop, { backgroundColor: theme.overlay }]}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: theme.cardBackgroundSolid,
              borderColor: theme.glassBorder,
              shadowColor: theme.isDark ? '#000000' : '#4C437A',
            },
            cardStyle,
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: toneBg }]}>
            {renderIcon()}
          </View>

          <Text style={[styles.title, { color: theme.primaryText }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.secondaryText }]}>{message}</Text>

          <View style={styles.actionsRow}>
            {resolvedActions.map((act, idx) => {
              const isCancel = act.variant === 'cancel';
              const isDestructive = act.variant === 'destructive';

              return (
                <Pressable
                  key={`${act.label}_${idx}`}
                  onPress={() => {
                    onClose();
                    act.onPress?.();
                  }}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: isCancel
                        ? theme.inputBackground
                        : isDestructive
                        ? theme.danger
                        : theme.primaryAccent,
                      opacity: pressed ? 0.84 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.actionText,
                      {
                        color: isCancel ? theme.primaryText : '#FFFFFF',
                      },
                    ]}
                  >
                    {act.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  backdrop: {
    flex: 1,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20.5,
    textAlign: 'center',
    marginBottom: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
  },
});

