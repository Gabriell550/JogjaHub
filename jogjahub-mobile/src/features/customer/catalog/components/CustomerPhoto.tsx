import React, { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../constants/theme';

const fallbackDokumentasi = require('../../../../assets/images/fallback-dokumentasi.jpg');
const fallbackGifting = require('../../../../assets/images/fallback-gifting.jpg');

function resolveFallbackSource(category?: string): ImageSourcePropType | undefined {
  if (!category) return undefined;
  const key = category.trim().toLowerCase();
  if (
    key.includes('dokumentasi') ||
    key.includes('fotografer') ||
    key.includes('videografer') ||
    key.includes('foto')
  ) {
    return fallbackDokumentasi;
  }
  if (
    key.includes('gifting') ||
    key.includes('florist') ||
    key.includes('selempang') ||
    key.includes('akrilik') ||
    key.includes('plakat') ||
    key.includes('bouquet') ||
    key.includes('buket')
  ) {
    return fallbackGifting;
  }
  return undefined;
}

type Props = {
  urls: string[];
  style?: StyleProp<ViewStyle>;
  fallbackCategory?: string;
};

export default function CustomerPhoto({ urls, style, fallbackCategory }: Props) {
  return <Photo key={JSON.stringify(urls)} urls={urls} style={style} fallbackCategory={fallbackCategory} />;
}

function Photo({ urls, style, fallbackCategory }: Props) {
  const [index, setIndex] = useState(0);
  const uri = urls[index];
  const fallbackSource = resolveFallbackSource(fallbackCategory);

  return (
    <View style={[styles.frame, style]}>
      {uri ? (
        <Image
          key={uri}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessible={false}
          onError={() => setIndex((current) => (current === index ? current + 1 : current))}
        />
      ) : fallbackSource ? (
        <Image source={fallbackSource} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} />
      ) : (
        <Ionicons name="image-outline" size={24} color={colors.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryFixed },
});
