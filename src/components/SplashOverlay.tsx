import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';

interface SplashOverlayProps {
  onFinish: () => void;
}

const WAVE_BARS = [0.28, 0.52, 0.85, 0.64, 1.0, 0.72, 0.45, 0.9, 0.58, 0.35, 0.75, 0.4];

function AnimatedWaveBar({ baseHeight, index }: { baseHeight: number; index: number }) {
  const scaleY = useSharedValue(0.25);

  useEffect(() => {
    scaleY.value = withDelay(
      index * 45,
      withRepeat(
        withSequence(
          withTiming(baseHeight, { duration: 460, easing: Easing.inOut(Easing.ease) }),
          withTiming(baseHeight * 0.32, { duration: 460, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, [baseHeight, index, scaleY]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: scaleY.value }],
  }));

  return <Animated.View style={[styles.waveBar, style]} />;
}

export function SplashOverlay({ onFinish }: SplashOverlayProps) {
  const containerOpacity = useSharedValue(1);
  const logoOpacity = useSharedValue(0);
  const logoTranslateY = useSharedValue(10);
  const creditOpacity = useSharedValue(0);
  const sheenOpacity = useSharedValue(0.15);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) });
    logoTranslateY.value = withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) });
    creditOpacity.value = withDelay(
      320,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.ease) })
    );
    sheenOpacity.value = withSequence(
      withTiming(0.45, { duration: 900 }),
      withTiming(0.2, { duration: 900 })
    );

    const timer = setTimeout(() => {
      containerOpacity.value = withTiming(
        0,
        { duration: 420, easing: Easing.inOut(Easing.ease) },
        (finished) => {
          if (finished) {
            runOnJS(onFinish)();
          }
        }
      );
    }, 1850);

    return () => clearTimeout(timer);
  }, [containerOpacity, creditOpacity, logoOpacity, logoTranslateY, onFinish, sheenOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ translateY: logoTranslateY.value }],
  }));

  const creditStyle = useAnimatedStyle(() => ({
    opacity: creditOpacity.value,
  }));

  const sheenStyle = useAnimatedStyle(() => ({
    opacity: sheenOpacity.value,
  }));

  return (
    <Animated.View style={[styles.overlay, containerStyle]} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, sheenStyle]}>
        <LinearGradient
          colors={['rgba(79, 139, 255, 0.14)', 'rgba(10, 12, 15, 0)']}
          start={{ x: 0.5, y: 0.15 }}
          end={{ x: 0.5, y: 0.7 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View style={[styles.centerBlock, logoStyle]}>
        <View style={styles.waveRow}>
          {WAVE_BARS.map((h, i) => (
            <AnimatedWaveBar key={i} baseHeight={h} index={i} />
          ))}
        </View>

        <Text style={styles.brand}>MICER</Text>
        <Text style={styles.tagline}>LIVE WIRELESS MICROPHONE</Text>
      </Animated.View>

      <Animated.View style={[styles.footer, creditStyle]}>
        <Text style={styles.credit}>MADE WITH PASSION BY HARIRAJAN</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.background,
    zIndex: 100,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 64,
  },
  centerBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    gap: 5,
    marginBottom: 8,
  },
  waveBar: {
    width: 3,
    height: 40,
    borderRadius: 2,
    backgroundColor: Colors.accent,
  },
  brand: {
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: 10,
    color: Colors.textPrimary,
  },
  tagline: {
    fontFamily: Typography.monoFamily,
    fontSize: 11,
    letterSpacing: 2.6,
    color: Colors.textSecondary,
  },
  footer: {
    alignItems: 'center',
  },
  credit: {
    fontFamily: Typography.monoFamily,
    fontSize: 10,
    letterSpacing: 2.0,
    color: Colors.textMuted,
  },
});
