import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Mic, MicOff, Square } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';

interface MicrophoneButtonProps {
  isStreaming: boolean;
  isMuted: boolean;
  audioLevelRms: number;
  onPress: () => void;
}

export function MicrophoneButton({
  isStreaming,
  isMuted,
  audioLevelRms,
  onPress,
}: MicrophoneButtonProps) {
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (isStreaming) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.0, { duration: 0 }),
          withTiming(1.26, { duration: 1500 })
        ),
        -1,
        false
      );
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.45, { duration: 100 }),
          withTiming(0, { duration: 1400 })
        ),
        -1,
        false
      );
    } else {
      pulseScale.value = withTiming(1, { duration: 250 });
      pulseOpacity.value = withTiming(0, { duration: 250 });
    }
  }, [isStreaming, pulseOpacity, pulseScale]);

  const outerPulseStyle = useAnimatedStyle(() => {
    const levelBoost = isStreaming && !isMuted ? audioLevelRms * 0.14 : 0;
    return {
      transform: [{ scale: pulseScale.value + levelBoost }],
      opacity: pulseOpacity.value,
    };
  });

  const innerButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const handlePressIn = () => {
    pressScale.set(withSpring(0.95, { damping: 16, stiffness: 260 }));
  };

  const handlePressOut = () => {
    pressScale.set(withSpring(1, { damping: 16, stiffness: 260 }));
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.ringStage}>
        <Animated.View
          style={[
            styles.pulseRing,
            { borderColor: isMuted && isStreaming ? Colors.warning : Colors.accent },
            outerPulseStyle,
          ]}
        />

        <Animated.View style={innerButtonStyle}>
          <Pressable
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            accessibilityRole="button"
            accessibilityLabel={isStreaming ? 'Stop Microphone' : 'Start Microphone'}
            style={[
              styles.button,
              isStreaming && styles.buttonActive,
              isStreaming && isMuted && styles.buttonMuted,
            ]}
          >
            {isStreaming ? (
              isMuted ? (
                <MicOff size={34} color={Colors.warning} strokeWidth={1.8} />
              ) : (
                <Square size={26} color={Colors.accent} fill={Colors.accent} />
              )
            ) : (
              <Mic size={36} color={Colors.textPrimary} strokeWidth={1.7} />
            )}
          </Pressable>
        </Animated.View>
      </View>

      <Text style={[styles.stateLabel, isStreaming && { color: Colors.accent }]}>
        {isStreaming ? 'STOP MICROPHONE' : 'START MICROPHONE'}
      </Text>
    </View>
  );
}

const BUTTON_SIZE = 136;

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 18,
  },
  ringStage: {
    width: BUTTON_SIZE + 44,
    height: BUTTON_SIZE + 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: BUTTON_SIZE + 12,
    height: BUTTON_SIZE + 12,
    borderRadius: (BUTTON_SIZE + 12) / 2,
    borderWidth: 1.5,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: '#121927',
    borderColor: Colors.accent,
  },
  buttonMuted: {
    borderColor: Colors.warning,
    backgroundColor: '#1C1810',
  },
  stateLabel: {
    fontFamily: Typography.monoFamily,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.8,
    color: Colors.textSecondary,
  },
});

