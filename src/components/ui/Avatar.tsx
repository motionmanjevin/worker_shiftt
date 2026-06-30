import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { colors, fonts } from '@/theme';
import { getInitials } from '@/utils/format';

interface AvatarProps {
  name: string;
  size?: number;
  color?: string;
  imageUrl?: string;
}

export function Avatar({ name, size = 40, color = colors.primary }: AvatarProps) {
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color + '18',
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize: size * 0.34, color }]}>{getInitials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: fonts.semiBold,
  },
});
