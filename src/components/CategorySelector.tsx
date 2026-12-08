import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORIES } from '../constants/categories';
import { useTheme } from '../hooks/useTheme';
import { ReminderCategory } from '../types/reminder';
import { CategoryIcon } from './CategoryIcon';

interface CategorySelectorProps {
  selected: ReminderCategory;
  onSelect: (category: ReminderCategory) => void;
}

export function CategorySelector({ selected, onSelect }: CategorySelectorProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.grid}>
      {CATEGORIES.map((cat) => {
        const isSelected = selected === cat.id;
        const accent = theme.isDark ? cat.colorDark : cat.colorLight;

        return (
          <Pressable
            key={cat.id}
            onPress={() => onSelect(cat.id)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: isSelected
                  ? theme.isDark
                    ? 'rgba(167, 139, 250, 0.16)'
                    : 'rgba(121, 101, 216, 0.10)'
                  : theme.cardBackground,
                borderColor: isSelected ? accent : theme.glassBorder,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={cat.label}
          >
            <CategoryIcon category={cat.id} size={18} boxSize={34} />
            <Text
              style={[
                styles.label,
                {
                  color: isSelected ? theme.primaryText : theme.secondaryText,
                  fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_500Medium',
                },
              ]}
              numberOfLines={1}
            >
              {cat.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '23%',
    minWidth: 74,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: 1.2,
    gap: 8,
  },
  label: {
    fontSize: 12,
  },
});

