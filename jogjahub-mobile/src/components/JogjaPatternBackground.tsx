// From Uiverse.io by elijahgummer - https://uiverse.io/elijahgummer/mean-emu-70
// MIT License, Copyright (c) elijahgummer (Elijah W Gummer)
import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Defs, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { customerColors } from '../constants/theme/customer';
import { tenantColors } from '../constants/theme/tenant';

export type PatternVariant = 'customer' | 'tenant';

type PatternPalette = {
  field: string;
  accent: string;
  accentOpacity: number;
};

const TILE_SIZE = 30;
const GRADIENT_RADIUS = Math.hypot(TILE_SIZE / 2, TILE_SIZE / 2);
// Exact multiple of TILE_SIZE so the 8s linear loop wraps without a seam jump.
const LOOP_DISTANCE = TILE_SIZE * 5;
const EDGE_MARGIN = TILE_SIZE;
const ANIMATION_DURATION_MS = 8000;

const PALETTES: Record<PatternVariant, PatternPalette> = {
  customer: {
    field: customerColors.canvas,
    accent: customerColors.accent,
    accentOpacity: 0.65,
  },
  tenant: {
    field: tenantColors.canvas,
    accent: tenantColors.hero,
    accentOpacity: 0.65,
  },
};

const PatternSurfaceContext = createContext(false);

export function useHasPatternBackground(): boolean {
  return useContext(PatternSurfaceContext);
}

type JogjaPatternBackgroundProps = {
  variant?: PatternVariant;
  paused?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

function PatternLayer({ variant, paused }: { variant: PatternVariant; paused: boolean }) {
  const palette = PALETTES[variant];
  const progress = useRef(new Animated.Value(0)).current;
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Start true so Reduce Motion users do not see a flash before the async check resolves.
  const [reduceMotion, setReduceMotion] = useState(true);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const idPrefix = 'jogja-pattern-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {
        if (mounted) setReduceMotion(false);
      });
    const motionSub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    const appSub = AppState.addEventListener('change', state => setAppActive(state === 'active'));
    return () => {
      mounted = false;
      motionSub.remove();
      appSub.remove();
    };
  }, []);

  useEffect(() => {
    if (paused || !appActive || reduceMotion) return;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: ANIMATION_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [paused, appActive, reduceMotion, progress]);

  const { width, height } = size;
  const translate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, LOOP_DISTANCE],
  });
  const patternId = `${idPrefix}-tile`;
  const outerId = `${idPrefix}-outer`;
  const innerId = `${idPrefix}-inner`;

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.clip, { backgroundColor: palette.field }]}
      onLayout={({ nativeEvent: { layout } }) => {
        setSize(prev =>
          prev.width === layout.width && prev.height === layout.height
            ? prev
            : { width: layout.width, height: layout.height },
        );
      }}
    >
      {width > 0 && height > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            width: width + LOOP_DISTANCE + EDGE_MARGIN * 2,
            height: height + LOOP_DISTANCE + EDGE_MARGIN * 2,
            top: -(LOOP_DISTANCE + EDGE_MARGIN),
            left: -(LOOP_DISTANCE + EDGE_MARGIN),
            transform: [{ translateX: translate }, { translateY: translate }],
          }}
        >
          <Svg width="100%" height="100%">
            <Defs>
              {/* Explicit 0% and 100% stops avoid Skia radial clamping quirks on Android. */}
              <RadialGradient
                id={outerId}
                gradientUnits="userSpaceOnUse"
                cx={TILE_SIZE / 2}
                cy={TILE_SIZE / 2}
                rx={GRADIENT_RADIUS}
                ry={GRADIENT_RADIUS}
              >
                <Stop offset="0%" stopColor={palette.field} stopOpacity={0} />
                <Stop offset="10%" stopColor={palette.field} stopOpacity={0} />
                <Stop offset="20%" stopColor={palette.field} stopOpacity={1} />
                <Stop offset="100%" stopColor={palette.field} stopOpacity={1} />
              </RadialGradient>
              <RadialGradient
                id={innerId}
                gradientUnits="userSpaceOnUse"
                cx={TILE_SIZE / 2}
                cy={TILE_SIZE / 2}
                rx={GRADIENT_RADIUS}
                ry={GRADIENT_RADIUS}
              >
                <Stop offset="0%" stopColor={palette.field} stopOpacity={1} />
                <Stop offset="10%" stopColor={palette.field} stopOpacity={1} />
                <Stop offset="20%" stopColor={palette.field} stopOpacity={0} />
                <Stop offset="100%" stopColor={palette.field} stopOpacity={0} />
              </RadialGradient>
              <Pattern id={patternId} patternUnits="userSpaceOnUse" width={TILE_SIZE} height={TILE_SIZE}>
                <Rect width={TILE_SIZE} height={TILE_SIZE} fill={palette.field} />
                <Rect
                  width={TILE_SIZE}
                  height={TILE_SIZE}
                  fill={palette.accent}
                  fillOpacity={palette.accentOpacity}
                />
                <Rect width={TILE_SIZE} height={TILE_SIZE} fill={`url(#${outerId})`} />
                <Rect width={TILE_SIZE} height={TILE_SIZE} fill={`url(#${innerId})`} />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${patternId})`} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

export function JogjaPatternBackground({
  variant = 'customer',
  paused = false,
  style,
  children,
}: JogjaPatternBackgroundProps) {
  if (children === undefined) {
    return <PatternLayer variant={variant} paused={paused} />;
  }

  return (
    <View style={[styles.host, { backgroundColor: PALETTES[variant].field }, style]}>
      <PatternLayer variant={variant} paused={paused} />
      <PatternSurfaceContext.Provider value={true}>{children}</PatternSurfaceContext.Provider>
    </View>
  );
}

export function FocusedJogjaPatternBackground({
  variant,
  style,
  children,
}: {
  variant: PatternVariant;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const isFocused = useIsFocused();
  return (
    <JogjaPatternBackground variant={variant} paused={!isFocused} style={style}>
      {children}
    </JogjaPatternBackground>
  );
}

export function withJogjaPattern<P extends object>(
  Component: React.ComponentType<P>,
  variant: PatternVariant,
): React.FC<P> {
  const WrappedScreen: React.FC<P> = props => (
    <FocusedJogjaPatternBackground variant={variant}>
      <Component {...props} />
    </FocusedJogjaPatternBackground>
  );
  WrappedScreen.displayName = `WithJogjaPattern(${Component.displayName ?? Component.name ?? 'Screen'})`;
  return WrappedScreen;
}

export default JogjaPatternBackground;

const styles = StyleSheet.create({
  host: {
    flex: 1,
    overflow: 'hidden',
  },
  clip: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
});
