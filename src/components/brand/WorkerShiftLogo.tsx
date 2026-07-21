import React from 'react';
import { Image, View, ViewStyle, StyleProp, ImageStyle } from 'react-native';

type Props = {
  width?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/** Worker Shift logo — brand PNG as provided */
export function WorkerShiftLogo({ width = 168, height = 112, style }: Props) {
  const imgStyle: StyleProp<ImageStyle> = { width, height };

  return (
    <View style={style}>
      <Image
        source={require('../../../assets/logo/ws-mark.png')}
        style={imgStyle}
        resizeMode="contain"
        accessibilityLabel="Worker Shift"
      />
    </View>
  );
}
