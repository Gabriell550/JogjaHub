/*
 * From Uiverse.io by Novaxlo - https://uiverse.io/Novaxlo/kind-snail-5
 * MIT License, Copyright (c) Novaxlo (Novaxlo)
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { colors, spacing, typography } from '../../constants/theme';

export type CapybaraLoaderSize = 'sm' | 'md' | 'lg';

type CapybaraLoaderProps = {
  label?: string;
  size?: CapybaraLoaderSize;
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
};

const COLOR_BODY = 'rgb(204, 125, 45)';
const COLOR_BODY_SOFT = 'rgb(198, 121, 43)';
const COLOR_MID = 'rgb(144, 91, 37)';
const COLOR_DARK = 'rgb(83, 56, 28)';

const SCALE_BY_SIZE: Record<CapybaraLoaderSize, number> = {
  sm: 0.45,
  md: 0.75,
  lg: 0.9,
};

export function CapybaraLoader({
  label = 'Memuat data...',
  size = 'md',
  fullScreen = false,
  style,
}: CapybaraLoaderProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [reduceMotion, setReduceMotion] = useState(false);

  const bodyCycle = useRef(new Animated.Value(0)).current;
  const backLegCycle = useRef(new Animated.Value(0)).current;
  const lineCycle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      setReduceMotion(enabled);
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';

    if (reduceMotion) {
      bodyCycle.stopAnimation();
      backLegCycle.stopAnimation();
      lineCycle.stopAnimation();
      bodyCycle.setValue(0);
      backLegCycle.setValue(0);
      // Keep the dashed ground visible when motion is paused.
      lineCycle.setValue(0.5);
      return;
    }

    bodyCycle.setValue(0);
    backLegCycle.setValue(0);
    lineCycle.setValue(0);

    const bodyAnim = Animated.loop(
      Animated.timing(bodyCycle, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver,
      }),
    );

    const backLegAnim = Animated.sequence([
      Animated.delay(75),
      Animated.loop(
        Animated.timing(backLegCycle, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver,
        }),
      ),
    ]);

    const lineAnim = Animated.loop(
      Animated.timing(lineCycle, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver,
      }),
    );

    bodyAnim.start();
    backLegAnim.start();
    lineAnim.start();

    return () => {
      bodyAnim.stop();
      backLegAnim.stop();
      lineAnim.stop();
    };
  }, [reduceMotion, bodyCycle, backLegCycle, lineCycle]);

  // Base 1em = 16dp scaled directly so the layout box matches the visible bounds.
  const u = 16 * SCALE_BY_SIZE[size];
  const loaderW = 14 * u;
  const loaderH = 10 * u;
  const capyAreaH = 7.5 * u;
  const trackH = 2.5 * u;

  const bodyW = loaderW * 0.85;
  const bodyH = capyAreaH;
  const headW = 7.5 * u;
  const headH = 7 * u;
  const earSize = 2 * u;
  const mouthW = 3.5 * u;
  const mouthH = 2 * u;
  const haunchW = 6 * u;
  const haunchH = 5 * u;
  const frontLegW = 1.75 * u;
  const frontLegH = 3 * u;
  const backLegW = 1.25 * u;
  const backLegH = 2 * u;
  const lineW = 50 * u;
  const lineH = 0.5 * u;

  const bodyTranslate = bodyCycle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, bodyW * 0.02, 0],
  });
  const headTranslate = bodyCycle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, headW * 0.02, 0],
  });
  const haunchTranslate = bodyCycle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, haunchW * 0.02, 0],
  });
  const frontLegRotate = bodyCycle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-45deg', '45deg', '-45deg'],
  });
  const frontLegTranslateX = bodyCycle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [-frontLegW * 0.05, frontLegW * 0.05, -frontLegW * 0.05],
  });
  const backLegRotate = backLegCycle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['45deg', '-45deg', '45deg'],
  });
  const lineTranslateX = lineCycle.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -lineW * 0.7],
  });
  const lineOpacity = lineCycle.interpolate({
    inputRange: [0, 0.05, 0.95, 1],
    outputRange: [0, 1, 1, 0],
  });

  const bodyGradId = `capy-body-${uid}`;
  const haunchGradId = `capy-haunch-${uid}`;
  const frontLegGradId = `capy-fleg-${uid}`;
  const backLegGradId = `capy-bleg-${uid}`;
  const frontLegClipId = `capy-fclip-${uid}`;
  const backLegClipId = `capy-bclip-${uid}`;
  const earLeftGradId = `capy-earl-${uid}`;
  const earRightGradId = `capy-earr-${uid}`;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[
        styles.wrapper,
        fullScreen && styles.fullScreen,
        size === 'sm' && styles.wrapperCompact,
        style,
      ]}
    >
      <View
        importantForAccessibility="no-hide-descendants"
        style={[styles.stage, { width: loaderW, height: loaderH }]}
      >
        <View style={[styles.capybara, { width: loaderW, height: capyAreaH }]}>
          <Animated.View
            style={[
              styles.body,
              { width: bodyW, height: bodyH, transform: [{ translateX: bodyTranslate }] },
            ]}
          >
            <Svg width={bodyW} height={bodyH}>
              <Defs>
                <LinearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={COLOR_BODY} />
                  <Stop offset="70%" stopColor={COLOR_BODY_SOFT} />
                  <Stop offset="90%" stopColor={COLOR_MID} />
                  <Stop offset="100%" stopColor={COLOR_DARK} />
                </LinearGradient>
              </Defs>
              <Rect
                x={0}
                y={0}
                width={bodyW}
                height={bodyH}
                rx={bodyW * 0.45}
                ry={bodyH * 0.45}
                fill={`url(#${bodyGradId})`}
              />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.haunch,
              { width: haunchW, height: haunchH, transform: [{ translateX: haunchTranslate }] },
            ]}
          >
            <Svg width={haunchW} height={haunchH}>
              <Defs>
                <LinearGradient id={haunchGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={COLOR_BODY} />
                  <Stop offset="82%" stopColor={COLOR_BODY_SOFT} />
                  <Stop offset="95%" stopColor={COLOR_MID} />
                  <Stop offset="100%" stopColor={COLOR_DARK} />
                </LinearGradient>
              </Defs>
              <Rect
                x={0}
                y={0}
                width={haunchW}
                height={haunchH}
                rx={2 * u}
                ry={2 * u}
                fill={`url(#${haunchGradId})`}
              />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.leg,
              {
                width: backLegW,
                height: backLegH,
                left: 0.5 * u,
                transform: [{ rotate: backLegRotate }],
              },
            ]}
          >
            <Svg width={backLegW} height={backLegH}>
              <Defs>
                <ClipPath id={backLegClipId}>
                  <Rect x={0} y={0} width={backLegW} height={backLegH} rx={0.75 * u} ry={0.75 * u} />
                </ClipPath>
                <LinearGradient id={backLegGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={COLOR_BODY} />
                  <Stop offset="55%" stopColor={COLOR_BODY_SOFT} />
                  <Stop offset="80%" stopColor={COLOR_MID} />
                  <Stop offset="100%" stopColor={COLOR_DARK} />
                </LinearGradient>
              </Defs>
              <G clipPath={`url(#${backLegClipId})`}>
                <Rect x={0} y={0} width={backLegW} height={backLegH} fill={COLOR_DARK} />
                <Rect
                  x={0}
                  y={-0.5 * u}
                  width={backLegW}
                  height={backLegH}
                  rx={0.75 * u}
                  ry={0.75 * u}
                  fill={`url(#${backLegGradId})`}
                />
              </G>
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.leg,
              {
                width: frontLegW,
                height: frontLegH,
                left: 3.25 * u,
                transform: [{ rotate: frontLegRotate }, { translateX: frontLegTranslateX }],
              },
            ]}
          >
            <Svg width={frontLegW} height={frontLegH}>
              <Defs>
                <ClipPath id={frontLegClipId}>
                  <Rect
                    x={0}
                    y={0}
                    width={frontLegW}
                    height={frontLegH}
                    rx={0.75 * u}
                    ry={0.75 * u}
                  />
                </ClipPath>
                <LinearGradient id={frontLegGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={COLOR_BODY} />
                  <Stop offset="55%" stopColor={COLOR_BODY_SOFT} />
                  <Stop offset="80%" stopColor={COLOR_MID} />
                  <Stop offset="100%" stopColor={COLOR_DARK} />
                </LinearGradient>
              </Defs>
              <G clipPath={`url(#${frontLegClipId})`}>
                <Rect x={0} y={0} width={frontLegW} height={frontLegH} fill={COLOR_DARK} />
                <Rect
                  x={0}
                  y={-0.5 * u}
                  width={frontLegW}
                  height={frontLegH}
                  rx={0.75 * u}
                  ry={0.75 * u}
                  fill={`url(#${frontLegGradId})`}
                />
              </G>
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.headWrap,
              { width: headW, height: headH, transform: [{ translateX: headTranslate }] },
            ]}
          >
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: -1 * u,
                width: headW,
                height: headH,
                borderRadius: 3.5 * u,
                backgroundColor: COLOR_DARK,
              }}
            />

            <View
              style={{
                width: headW,
                height: headH,
                borderRadius: 3.5 * u,
                backgroundColor: COLOR_BODY,
              }}
            >
              <View
                style={[
                  styles.ear,
                  { width: earSize, height: earSize, borderRadius: earSize / 2, left: 0 },
                ]}
              >
                <Svg width={earSize} height={earSize} style={StyleSheet.absoluteFill}>
                  <Defs>
                    <LinearGradient id={earLeftGradId} x1="100%" y1="100%" x2="0%" y2="0%">
                      <Stop offset="0%" stopColor={COLOR_BODY} />
                      <Stop offset="70%" stopColor={COLOR_BODY_SOFT} />
                      <Stop offset="90%" stopColor={COLOR_MID} />
                      <Stop offset="100%" stopColor={COLOR_DARK} />
                    </LinearGradient>
                  </Defs>
                  <Rect x={0} y={0} width={earSize} height={earSize} fill={`url(#${earLeftGradId})`} />
                </Svg>
                <View
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0.5 * u,
                    width: earSize,
                    height: 1 * u,
                    transform: [{ rotate: '-45deg' }],
                  }}
                >
                  <Svg width={earSize} height={1 * u}>
                    <Ellipse cx={u} cy={0.5 * u} rx={u} ry={0.5 * u} fill={COLOR_DARK} />
                  </Svg>
                </View>
              </View>

              <View
                style={[
                  styles.ear,
                  { width: earSize, height: earSize, borderRadius: earSize / 2, left: 5 * u },
                ]}
              >
                <Svg width={earSize} height={earSize}>
                  <Defs>
                    <LinearGradient id={earRightGradId} x1="29%" y1="95%" x2="71%" y2="5%">
                      <Stop offset="0%" stopColor={COLOR_BODY} />
                      <Stop offset="70%" stopColor={COLOR_BODY_SOFT} />
                      <Stop offset="90%" stopColor={COLOR_MID} />
                      <Stop offset="100%" stopColor={COLOR_DARK} />
                    </LinearGradient>
                  </Defs>
                  <Rect x={0} y={0} width={earSize} height={earSize} fill={`url(#${earRightGradId})`} />
                </Svg>
              </View>

              <View
                style={[
                  styles.mouth,
                  {
                    width: mouthW,
                    height: mouthH,
                    left: 2.5 * u,
                    padding: 0.5 * u,
                  },
                ]}
              >
                <Svg width={mouthW} height={mouthH} style={StyleSheet.absoluteFill}>
                  <Ellipse cx={mouthW / 2} cy={mouthH / 2} rx={mouthW / 2} ry={mouthH / 2} fill={COLOR_DARK} />
                </Svg>
                <View
                  style={{
                    width: 0.25 * u,
                    height: 0.75 * u,
                    borderRadius: 0.25 * u,
                    backgroundColor: COLOR_BODY,
                    transform: [{ rotate: '-45deg' }],
                  }}
                />
                <View
                  style={{
                    width: 0.25 * u,
                    height: 0.75 * u,
                    borderRadius: 0.25 * u,
                    backgroundColor: COLOR_BODY,
                    transform: [{ rotate: '45deg' }],
                  }}
                />
              </View>

              <View
                style={[
                  styles.eye,
                  {
                    width: 1.75 * u,
                    height: 0.5 * u,
                    bottom: 3.5 * u,
                    left: 5.5 * u,
                    borderRadius: 0.25 * u,
                    transform: [{ rotate: '-45deg' }],
                  },
                ]}
              />
              <View
                style={[
                  styles.eye,
                  {
                    width: 2 * u,
                    height: 0.5 * u,
                    bottom: 3.5 * u,
                    left: 1.5 * u,
                    borderRadius: 0.25 * u,
                    transform: [{ rotate: '45deg' }],
                  },
                ]}
              />
            </View>
          </Animated.View>
        </View>

        <View style={[styles.track, { width: loaderW, height: trackH }]}>
          <Animated.View
            style={{
              width: lineW,
              height: lineH,
              opacity: lineOpacity,
              transform: [{ translateX: lineTranslateX }],
            }}
          >
            <Svg width={lineW} height={lineH}>
              <Line
                x1={0}
                y1={lineH / 2}
                x2={lineW}
                y2={lineH / 2}
                stroke={COLOR_DARK}
                strokeWidth={lineH}
                strokeDasharray={`${1.5 * u} ${1.1 * u}`}
              />
            </Svg>
          </Animated.View>
        </View>
      </View>

      {label ? (
        <Text style={[styles.label, size === 'sm' && styles.labelCompact]}>{label}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.stackLg,
    paddingHorizontal: spacing.gutter,
  },
  wrapperCompact: {
    paddingVertical: spacing.stackMd,
    paddingHorizontal: spacing.stackSm,
  },
  fullScreen: {
    flex: 1,
    paddingVertical: spacing.stackXl,
  },
  stage: {
    position: 'relative',
    zIndex: 1,
  },
  capybara: {
    position: 'relative',
    zIndex: 2,
  },
  body: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1,
  },
  haunch: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    zIndex: 2,
  },
  leg: {
    position: 'absolute',
    bottom: 0,
    zIndex: 2,
  },
  headWrap: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    zIndex: 3,
  },
  ear: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
    zIndex: 3,
  },
  mouth: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  eye: {
    position: 'absolute',
    backgroundColor: COLOR_DARK,
  },
  track: {
    position: 'relative',
    zIndex: 1,
    overflow: 'hidden',
  },
  label: {
    marginTop: spacing.stackSm,
    fontFamily: typography.labelLg.fontFamily,
    fontSize: typography.labelLg.fontSize,
    fontWeight: typography.labelLg.fontWeight,
    lineHeight: typography.labelLg.lineHeight,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  labelCompact: {
    marginTop: 4,
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    lineHeight: typography.bodySm.lineHeight,
  },
});
