import React from 'react';
import { Image, ImageStyle, StyleProp, ViewStyle } from 'react-native';

type PropertyArtworkProps = {
  style: StyleProp<ViewStyle>;
  label?: string;
  variant?: 'card' | 'hero';
};

export function PropertyArtwork({ style, label = 'Illustration of an apartment building', variant = 'card' }: PropertyArtworkProps) {
  return (
    <Image
      accessibilityLabel={label}
      source={variant === 'hero' ? require('../../assets/property-hero.png') : require('../../assets/property-residency.png')}
      resizeMode={variant === 'hero' ? 'contain' : 'cover'}
      style={style as StyleProp<ImageStyle>}
    />
  );
}
