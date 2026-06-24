import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/** Passthrough — page-load bounce animations removed for a calmer feel */
export function FadeIn({ children, style }: FadeInProps) {
  return <View style={style}>{children}</View>;
}

export function FadeInView({ children, style }: FadeInProps) {
  return <View style={style}>{children}</View>;
}
