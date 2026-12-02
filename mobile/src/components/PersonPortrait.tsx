import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

type PersonPortraitProps = {
  role: 'owner' | 'tenant';
  style: StyleProp<ImageStyle>;
};

export function PersonPortrait({ role, style }: PersonPortraitProps) {
  return (
    <Image
      accessibilityLabel={role === 'owner' ? 'Property owner illustration' : 'Tenant illustration'}
      source={role === 'owner' ? require('../../assets/owner-portrait.png') : require('../../assets/tenant-portrait.png')}
      resizeMode="contain"
      style={style}
    />
  );
}
