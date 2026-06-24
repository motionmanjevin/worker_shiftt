import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import { StyleSheet, View, ScrollView, ViewStyle, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';

export type ScreenScrollRef = {
  scrollTo: (opts: { y?: number; animated?: boolean }) => void;
  scrollToTop: (animated?: boolean) => void;
};

interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  padding?: boolean;
  style?: ViewStyle;
  onRefresh?: () => void;
  refreshing?: boolean;
  background?: string;
}

export const ScreenContainer = forwardRef<ScreenScrollRef, ScreenContainerProps>(
  function ScreenContainer(
    {
      children,
      scrollable = true,
      padding = true,
      style,
      onRefresh,
      refreshing = false,
      background = colors.white,
    },
    ref
  ) {
    const insets = useSafeAreaInsets();
    const scrollRef = useRef<ScrollView>(null);

    useImperativeHandle(ref, () => ({
      scrollTo: ({ y = 0, animated = true }) => {
        scrollRef.current?.scrollTo({ y, animated });
      },
      scrollToTop: (animated = true) => {
        scrollRef.current?.scrollTo({ y: 0, animated });
      },
    }));

    const content = scrollable ? (
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          padding && styles.padding,
          { paddingBottom: insets.bottom + 100 },
          style,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    ) : (
      <View style={[styles.content, padding && styles.padding, style]}>{children}</View>
    );

    return (
      <View style={[styles.container, { paddingTop: insets.top, backgroundColor: background }]}>
        {content}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  padding: {
    paddingHorizontal: spacing.xl,
  },
});
