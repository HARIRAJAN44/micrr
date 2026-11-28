import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';

export default function AboutScreen() {
  const router = useRouter();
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
        <Text style={styles.headerTitle}>About</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.brand}>MICER</Text>
          <Text style={styles.subtitle}>Live Bluetooth Microphone</Text>
          <Text style={styles.version}>Version {appVersion}</Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockLabel}>DEVELOPER</Text>
          <Text style={styles.blockTitle}>Harirajan</Text>
          <Text style={styles.blockBody}>
            Designed and engineered to turn your smartphone into a clean, low-latency
            wireless microphone for Bluetooth speakers.
          </Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockLabel}>AUDIO PIPELINE</Text>
          <Text style={styles.blockBody}>
            Built-in Microphone → Native PCM Capture (AudioRecord / AVAudioEngine) →
            Hardware Noise & Echo Suppression → 100 Hz High-Pass & Speech Limiter →
            Bluetooth Audio Output.
          </Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockLabel}>BLUETOOTH LATENCY NOTE</Text>
          <Text style={styles.blockBody}>
            MICER minimizes application-side buffering, but standard Bluetooth A2DP
            speakers introduce inherent wireless codec buffering (typically 80–200 ms)
            controlled by the operating system and speaker hardware.
          </Text>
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
  content: {
    padding: 20,
    gap: 20,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 28,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
    gap: 6,
  },
  brand: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 8,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  version: {
    fontFamily: Typography.monoFamily,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  block: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  blockLabel: {
    ...Typography.sectionLabel,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  blockBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});

