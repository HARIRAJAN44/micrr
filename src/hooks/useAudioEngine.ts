import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { audioService, DEFAULT_AUDIO_CONFIG } from '../services/audioService';
import { usePermissions } from './usePermissions';
import type {
  AudioEngineConfig,
  AudioLevelEvent,
  AudioOutputDevice,
  NativeCapabilities,
} from '../types/audio';

const INITIAL_LEVEL: AudioLevelEvent = {
  rms: 0,
  peak: 0,
  db: -60,
  bands: new Array(24).fill(0),
};

interface AudioEngineContextValue {
  isStreaming: boolean;
  isAvailable: boolean;
  config: AudioEngineConfig;
  level: AudioLevelEvent;
  sampleRate: number;
  estimatedLatencyMs: number;
  activeRoute: AudioOutputDevice | null;
  capabilities: NativeCapabilities;
  error: string | null;
  clearError: () => void;
  toggleMicrophone: () => Promise<void>;
  startMicrophone: () => Promise<void>;
  stopMicrophone: () => Promise<void>;
  updateConfig: (partial: Partial<AudioEngineConfig>) => void;
}

const AudioEngineContext = createContext<AudioEngineContextValue | null>(null);

export function AudioEngineProvider({ children }: { children: React.ReactNode }) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [config, setConfig] = useState<AudioEngineConfig>(DEFAULT_AUDIO_CONFIG);
  const [level, setLevel] = useState<AudioLevelEvent>(INITIAL_LEVEL);
  const [sampleRate, setSampleRate] = useState(48000);
  const [estimatedLatencyMs, setEstimatedLatencyMs] = useState(0);
  const [activeRoute, setActiveRoute] = useState<AudioOutputDevice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [capabilities] = useState<NativeCapabilities>(() => audioService.getCapabilities());

  const { requestPermissions } = usePermissions();

  useEffect(() => {
    const unsubLevel = audioService.onLevel((ev) => {
      setLevel(ev);
    });
    const unsubState = audioService.onStateChanged((ev) => {
      setIsStreaming(ev.isStreaming);
      setSampleRate(ev.sampleRate);
      setEstimatedLatencyMs(ev.estimatedLatencyMs);
      setActiveRoute(ev.activeRoute);
      if (ev.error) {
        setError(ev.error);
      }
    });
    return () => {
      unsubLevel();
      unsubState();
    };
  }, []);

  useEffect(() => {
    if (isStreaming) {
      activateKeepAwakeAsync('micer-live-stream').catch(() => {});
    } else {
      deactivateKeepAwake('micer-live-stream');
    }
  }, [isStreaming]);

  const startMicrophone = useCallback(async () => {
    setError(null);
    if (!audioService.isAvailable()) {
      setError(
        'Native audio engine unavailable in Expo Go. Build with EAS or expo run:android / run:ios.'
      );
      return;
    }

    const perms = await requestPermissions();
    if (!perms.microphone) {
      setError('Microphone permission is required to capture audio.');
      return;
    }

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await audioService.start(config);
      setIsStreaming(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to start microphone.';
      setError(msg);
      setIsStreaming(false);
    }
  }, [config, requestPermissions]);

  const stopMicrophone = useCallback(async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await audioService.stop();
    } finally {
      setIsStreaming(false);
      setLevel(INITIAL_LEVEL);
    }
  }, []);

  const toggleMicrophone = useCallback(async () => {
    if (isStreaming) {
      await stopMicrophone();
    } else {
      await startMicrophone();
    }
  }, [isStreaming, startMicrophone, stopMicrophone]);

  const updateConfig = useCallback((partial: Partial<AudioEngineConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      audioService.updateConfig(partial);
      return next;
    });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return React.createElement(
    AudioEngineContext.Provider,
    {
      value: {
        isStreaming,
        isAvailable: audioService.isAvailable(),
        config,
        level,
        sampleRate,
        estimatedLatencyMs,
        activeRoute,
        capabilities,
        error,
        clearError,
        toggleMicrophone,
        startMicrophone,
        stopMicrophone,
        updateConfig,
      },
    },
    children
  );
}

export function useAudioEngine(): AudioEngineContextValue {
  const ctx = useContext(AudioEngineContext);
  if (!ctx) {
    throw new Error('useAudioEngine must be used within AudioEngineProvider');
  }
  return ctx;
}
