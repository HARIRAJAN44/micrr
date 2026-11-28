import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bluetooth, ChevronRight, Settings } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';
import { useAudioEngine } from '../hooks/useAudioEngine';
import { useAudioDevices } from '../hooks/useAudioDevices';
import { ConnectionIndicator } from '../components/ConnectionIndicator';
import { AudioVisualizer } from '../components/AudioVisualizer';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { VolumeSlider } from '../components/VolumeSlider';

export default function HomeScreen() {
  const router = useRouter();
  const {
    isStreaming,
    config,
    level,
    estimatedLatencyMs,
    activeRoute,
    error,
    clearError,
    toggleMicrophone,
    updateConfig,
  } = useAudioEngine();

  const { activeDevice, bluetoothEnabled } = useAudioDevices();
  const currentSpeaker = activeRoute ?? activeDevice;
  const isBtConnected = Boolean(currentSpeaker?.isBluetooth && currentSpeaker.isConnected);

  const statusLabel = isStreaming
    ? 'LIVE'
    : isBtConnected
    ? 'BT READY'
    : bluetoothEnabled
    ? 'SPEAKER'
    : 'BT OFF';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Text style={styles.brandTitle}>MICER</Text>
          <ConnectionIndicator
            isLive={isStreaming}
            isConnected={isBtConnected}
            label={statusLabel}
          />
        </View>

        <Pressable
          onPress={() => router.push('/settings')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Open Settings"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        >
          <Settings size={20} color={Colors.textSecondary} strokeWidth={1.8} />
        </Pressable>
      </View>

      {/* Main Stage */}
      <View style={styles.stage}>
        {error ? (
          <Pressable onPress={clearError} style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </Pressable>
        ) : (
          <View style={styles.telemetryRow}>
            <Text style={styles.telemetryText}>
              {isStreaming
                ? `BUFFER ~${estimatedLatencyMs} ms`
                : 'READY FOR LIVE CAPTURE'}
            </Text>
          </View>
        )}

        <AudioVisualizer
          bands={level.bands}
          rms={level.rms}
          db={level.db}
          isStreaming={isStreaming}
          isMuted={config.muted}
        />

        <MicrophoneButton
          isStreaming={isStreaming}
          isMuted={config.muted}
          audioLevelRms={level.rms}
          onPress={toggleMicrophone}
        />
      </View>

      {/* Output Route Selector Strip */}
      <View style={styles.bottomSection}>
        <Pressable
          onPress={() => router.push('/bluetooth')}
          style={({ pressed }) => [styles.routeRow, pressed && styles.routeRowPressed]}
        >
          <View style={styles.routeLeft}>
            <View style={[styles.btIconBox, isBtConnected && styles.btIconBoxConnected]}>
              <Bluetooth
                size={17}
                color={isBtConnected ? Colors.accent : Colors.textSecondary}
              />
            </View>
            <View style={styles.routeTextCol}>
              <Text style={styles.routeCaption}>OUTPUT SPEAKER</Text>
              <Text style={styles.routeName} numberOfLines={1}>
                {currentSpeaker ? currentSpeaker.name : 'No Bluetooth speaker selected'}
              </Text>
            </View>
          </View>

          <View style={styles.routeAction}>
            <Text style={styles.changeText}>Change</Text>
            <ChevronRight size={16} color={Colors.textMuted} />
          </View>
        </Pressable>

        {/* Gain & DSP Controls */}
        <View style={styles.controlsPanel}>
          <VolumeSlider
            value={config.gain}
            muted={config.muted}
            onChange={(gain) => updateConfig({ gain })}
            onToggleMute={() => updateConfig({ muted: !config.muted })}
          />

          <View style={styles.divider} />

          <View style={styles.togglesGrid}>
            <View style={styles.toggleRow}>
              <View>
                <Text style={styles.toggleLabel}>Noise Cancellation</Text>
                <Text style={styles.toggleSub}>Suppress ambient room noise</Text>
              </View>
              <Switch
                value={config.noiseCancellation}
                onValueChange={(noiseCancellation) => updateConfig({ noiseCancellation })}
                trackColor={{ false: Colors.border, true: Colors.accent }}
                thumbColor={Colors.textPrimary}
              />
            </View>

            <View style={styles.toggleRow}>
              <View>
                <Text style={styles.toggleLabel}>Voice Enhancement</Text>
                <Text style={styles.toggleSub}>High-pass clarity & speech limiter</Text>
              </View>
              <Switch
                value={config.voiceEnhancement}
                onValueChange={(voiceEnhancement) => updateConfig({ voiceEnhancement })}
                trackColor={{ false: Colors.border, true: Colors.accent }}
                thumbColor={Colors.textPrimary}
              />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandTitle: {
    ...Typography.brand,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: Colors.surfacePressed,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  telemetryRow: {
    height: 24,
    justifyContent: 'center',
  },
  telemetryText: {
    fontFamily: Typography.monoFamily,
    fontSize: 11,
    letterSpacing: 1.4,
    color: Colors.textMuted,
  },
  errorBanner: {
    marginHorizontal: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.errorDim,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  errorText: {
    fontSize: 12,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  bottomSection: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 14,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  routeRowPressed: {
    backgroundColor: Colors.surfacePressed,
  },
  routeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  btIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btIconBoxConnected: {
    backgroundColor: Colors.accentDim,
  },
  routeTextCol: {
    flex: 1,
    gap: 2,
  },
  routeCaption: {
    ...Typography.sectionLabel,
    fontSize: 10,
  },
  routeName: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  routeAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
  },
  changeText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.accent,
  },
  controlsPanel: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
  },
  togglesGrid: {
    gap: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  toggleSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
});

