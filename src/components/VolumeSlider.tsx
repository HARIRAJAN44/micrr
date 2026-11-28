import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle } from 'react-native-reanimated';
import { Volume2, VolumeX } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';

interface VolumeSliderProps {
  value: number; // 0.0 to 2.0
  muted: boolean;
  onChange: (value: number) => void;
  onToggleMute: () => void;
}

const MAX_GAIN = 2.0;

export function VolumeSlider({
  value,
  muted,
  onChange,
  onToggleMute,
}: VolumeSliderProps) {
  const [trackWidth, setTrackWidth] = useState(240);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setTrackWidth(w);
  }, []);

  const updateFromX = useCallback(
    (x: number) => {
      const clampedRatio = Math.min(1, Math.max(0, x / trackWidth));
      const nextGain = Math.round(clampedRatio * MAX_GAIN * 20) / 20;
      onChange(nextGain);
    },
    [onChange, trackWidth]
  );

  const pan = Gesture.Pan()
    .onBegin((e) => {
      runOnJS(updateFromX)(e.x);
    })
    .onUpdate((e) => {
      runOnJS(updateFromX)(e.x);
    });

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.min(100, Math.max(0, (muted ? 0 : value / MAX_GAIN) * 100))}%`,
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    left: `${Math.min(100, Math.max(0, (muted ? 0 : value / MAX_GAIN) * 100))}%`,
  }));

  const percent = Math.round((muted ? 0 : value) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>APP OUTPUT GAIN</Text>
        <Text style={styles.valueText}>{muted ? 'MUTED' : `${percent}%`}</Text>
      </View>

      <View style={styles.controlsRow}>
        <Pressable
          onPress={onToggleMute}
          accessibilityRole="button"
          accessibilityLabel={muted ? 'Unmute microphone output' : 'Mute microphone output'}
          style={[styles.muteButton, muted && styles.muteButtonActive]}
        >
          {muted ? (
            <VolumeX size={18} color={Colors.warning} />
          ) : (
            <Volume2 size={18} color={Colors.textSecondary} />
          )}
        </Pressable>

        <GestureDetector gesture={pan}>
          <View style={styles.trackTouchArea} onLayout={handleLayout}>
            <View style={styles.track}>
              <View style={styles.unityMark} />
              <Animated.View
                style={[
                  styles.fill,
                  muted && { backgroundColor: Colors.textMuted },
                  fillStyle,
                ]}
              />
            </View>
            <Animated.View
              style={[
                styles.thumb,
                muted && { borderColor: Colors.textMuted },
                thumbStyle,
              ]}
            />
          </View>
        </GestureDetector>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    ...Typography.sectionLabel,
  },
  valueText: {
    fontFamily: Typography.monoFamily,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  muteButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteButtonActive: {
    borderColor: Colors.warning,
    backgroundColor: Colors.warningDim,
  },
  trackTouchArea: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  unityMark: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: Colors.textMuted,
    zIndex: 1,
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    marginLeft: -9,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.textPrimary,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
});

