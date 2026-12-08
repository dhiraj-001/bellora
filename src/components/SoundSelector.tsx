import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Volume2, VolumeX } from 'lucide-react-native';
import { SOUNDS } from '../constants/sounds';
import { useTheme } from '../hooks/useTheme';
import { previewSound } from '../services/soundService';
import { SoundId } from '../types/reminder';

interface SoundSelectorProps {
  selected: SoundId;
  onSelect: (soundId: SoundId) => void;
}

export function SoundSelector({ selected, onSelect }: SoundSelectorProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.list}>
      {SOUNDS.map((sound) => {
        const isSelected = selected === sound.id;
        const isSilent = sound.id === 'silent';

        return (
          <Pressable
            key={sound.id}
            onPress={() => onSelect(sound.id)}
            style={[
              styles.row,
              {
                backgroundColor: isSelected
                  ? theme.isDark
                    ? 'rgba(167, 139, 250, 0.14)'
                    : 'rgba(121, 101, 216, 0.10)'
                  : theme.cardBackground,
                borderColor: isSelected ? theme.primaryAccent : theme.glassBorder,
              },
            ]}
          >
            <View style={styles.left}>
              <View
                style={[
                  styles.radio,
                  {
                    borderColor: isSelected ? theme.primaryAccent : theme.mutedText,
                    backgroundColor: isSelected ? theme.primaryAccent : 'transparent',
                  },
                ]}
              >
                {isSelected ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
              </View>
              <View style={styles.textWrap}>
                <Text style={[styles.label, { color: theme.primaryText }]}>
                  {sound.label}
                </Text>
                <Text style={[styles.desc, { color: theme.secondaryText }]}>
                  {sound.description}
                </Text>
              </View>
            </View>

            {!isSilent ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  void previewSound(sound.id);
                }}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.previewBtn,
                  {
                    backgroundColor: theme.inputBackground,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
                accessibilityLabel={`Preview ${sound.label}`}
              >
                <Volume2 size={16} color={theme.primaryAccent} />
              </Pressable>
            ) : (
              <View style={[styles.previewBtn, { backgroundColor: theme.inputBackground }]}>
                <VolumeX size={16} color={theme.mutedText} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  desc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  previewBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

