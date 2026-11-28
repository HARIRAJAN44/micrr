import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';
import { useAudioEngine } from '../hooks/useAudioEngine';
import { usePermissions } from '../hooks/usePermissions';
import { QUALITY_PRESET_DETAILS } from '../services/noiseReductionService';
import type { AudioQualityPreset } from '../types/audio';

const PRESETS: AudioQualityPreset[] = ['low_latency', 'balanced', 'high_clarity'];

export default function SettingsScreen() {
  const router = useRouter();
  const { config, capabilities, updateConfig } = useAudioEngine();
  const { permissions, requestPermissions, openAppSettings } = usePermissions();

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        >
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Audio Processing */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>AUDIO PROCESSING</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Noise Reduction</Text>
                <Text style={styles.rowSub}>
                  {capabilities.noiseSuppressorSupported
                    ? 'Hardware noise suppressor available'
                    : 'Software fallback / OS dependent'}
                </Text>
              </View>
              <Switch
                value={config.noiseCancellation}
                onValueChange={(noiseCancellation) => updateConfig({ noiseCancellation })}
                trackColor={{ false: Colors.border, true: Colors.accent }}
                thumbColor={Colors.textPrimary}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Echo Reduction (AEC)</Text>
                <Text style={styles.rowSub}>
                  {capabilities.echoCancelerSupported
                    ? 'Acoustic echo canceler supported'
                    : 'Not supported on this device'}
                </Text>
              </View>
              <Switch
                value={config.echoCancellation}
                onValueChange={(echoCancellation) => updateConfig({ echoCancellation })}
                trackColor={{ false: Colors.border, true: Colors.accent }}
                thumbColor={Colors.textPrimary}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Voice Enhancement</Text>
                <Text style={styles.rowSub}>100 Hz high-pass filter & speech limiter</Text>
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

        {/* Audio Quality / Buffer Preset */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>LATENCY & BUFFER QUALITY</Text>
          <View style={styles.group}>
            {PRESETS.map((preset, idx) => {
              const info = QUALITY_PRESET_DETAILS[preset];
              const selected = config.qualityPreset === preset;
              return (
                <React.Fragment key={preset}>
                  {idx > 0 && <View style={styles.divider} />}
                  <Pressable
                    onPress={() => updateConfig({ qualityPreset: preset })}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View style={styles.rowText}>
                      <Text style={[styles.rowTitle, selected && { color: Colors.accent }]}>
                        {info.label}
                      </Text>
                      <Text style={styles.rowSub}>{info.description}</Text>
                    </View>
                    <View
                      style={[
                        styles.radioOuter,
                        selected && { borderColor: Colors.accent },
                      ]}
                    >
                      {selected && <View style={styles.radioInner} />}
                    </View>
                  </Pressable>
                </React.Fragment>
              );
            })}
          </View>
        </View>

        {/* Background Operation */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>BACKGROUND OPERATION</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Keep Mic Active in Background</Text>
                <Text style={styles.rowSub}>
                  {Platform.OS === 'android'
                    ? 'Runs an Android foreground microphone service with notification.'
                    : 'Uses iOS background audio mode while streaming is active.'}
                </Text>
              </View>
              <Switch
                value={config.backgroundEnabled}
                onValueChange={(backgroundEnabled) => updateConfig({ backgroundEnabled })}
                trackColor={{ false: Colors.border, true: Colors.accent }}
                thumbColor={Colors.textPrimary}
              />
            </View>
          </View>
        </View>

        {/* Permissions & Audio Route */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PERMISSIONS & SYSTEM</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Microphone Permission</Text>
                <Text style={styles.rowSub}>
                  {permissions.microphone ? 'Granted' : 'Required for live audio capture'}
                </Text>
              </View>
              {!permissions.microphone && (
                <Pressable onPress={requestPermissions} style={styles.actionPill}>
                  <Text style={styles.actionPillText}>Grant</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.divider} />

            <Pressable
              onPress={openAppSettings}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>System App Permissions</Text>
                <Text style={styles.rowSub}>Manage mic & Bluetooth access in OS settings</Text>
              </View>
              <ChevronRight size={17} color={Colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>APPLICATION</Text>
          <View style={styles.group}>
            <Pressable
              onPress={() => router.push('/about')}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>About MICER</Text>
                <Text style={styles.rowSub}>Version {appVersion} · Developed by Harirajan</Text>
              </View>
              <ChevronRight size={17} color={Colors.textMuted} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  headerSpacer: {
    width: 38,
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
  scrollContent: {
    padding: 20,
    gap: 24,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    ...Typography.sectionLabel,
    paddingHorizontal: 2,
  },
  group: {
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: {
    backgroundColor: Colors.surfacePressed,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  rowSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  actionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.accentDim,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  actionPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
  },
});

