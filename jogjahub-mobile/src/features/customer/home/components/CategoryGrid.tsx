import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { customerColors as c } from '../../../../constants/theme/customer';

interface CategoryGridProps {
  categories: { id: number; name: string }[];
  selectedId?: number;
  onSelectCategory: (id: number, name: string) => void;
}

type CategoryTheme = {
  icon: keyof typeof Ionicons.glyphMap;
  background: string;
  color: string;
};

const categoryThemes: Record<string, CategoryTheme> = {
  penginapan: {
    icon: 'bed-outline',
    background: '#FFF1E5',
    color: '#C2410C',
  },

  beautystyle: {
    icon: 'color-palette-outline',
    background: '#FCE7F3',
    color: '#BE185D',
  },

  gifting: {
    icon: 'gift-outline',
    background: '#F3E8FF',
    color: '#7E22CE',
  },

  dokumentasi: {
    icon: 'camera-outline',
    background: '#E0F2FE',
    color: '#0369A1',
  },
};

export default function CategoryGrid({
  categories,
  selectedId,
  onSelectCategory,
}: CategoryGridProps) {
  if (!categories.length) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Layanan JogjaHub</Text>

      <View style={styles.grid}>
        {categories.map(category => {
          const key = category.name
            .toLowerCase()
            .replace(/[^a-z]/g, '');

          const theme = categoryThemes[key] ?? {
            icon: 'grid-outline' as const,
            background: c.primaryLight,
            color: c.primary,
          };

          return (
            <TouchableOpacity
              key={category.id}
              style={[styles.item, selectedId === category.id && styles.selectedItem]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === category.id }}
              onPress={() =>
                onSelectCategory(category.id, category.name)
              }
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: theme.background },
                ]}
              >
                <Ionicons
                  name={theme.icon}
                  size={27}
                  color={theme.color}
                />
              </View>

              <Text style={styles.label}>
                {category.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 22,
  },

  title: {
    fontSize: 16,
    fontWeight: '700',
    color: c.text,
    marginBottom: 16,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 16,
  },

  item: {
    width: '25%',
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 8,
  },

  selectedItem: {
    opacity: 0.8,
  },

  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  label: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    color: c.text,
  },
});
