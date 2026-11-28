import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/theme';

interface AudioVisualizerProps {
  bands: number[];
  rms: number;
  db: number;
  isStreaming: boolean;
  isMuted: boolean;
}

const BAR_COUNT = 24;
const SVG_WIDTH = 288;
const SVG_HEIGHT = 64;
const BAR_WIDTH = 5;
const BAR_GAP = (SVG_WIDTH - BAR_COUNT * BAR_WIDTH) / (BAR_COUNT - 1);

export function AudioVisualizer({
  bands,
  rms,
  db,
  isStreaming,
  isMuted,
}: AudioVisualizerProps) {
  const safeBands =
    bands.length === BAR_COUNT ? bands : new Array<number>(BAR_COUNT).fill(0);

  const meterPercent = isStreaming && !isMuted ? Math.min(100, Math.round(rms * 140)) : 0;
  const formattedDb =
    isStreaming && !isMuted ? `${db.toFixed(1)} dBFS` : isMuted && isStreaming ? 'MUTED' : '--.- dBFS';

  return (
    <View style={styles.container}>
      <Svg width={SVG_WIDTH} height={SVG_HEIGHT} viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}>
        {safeBands.map((value, idx) => {
          const activeVal = isStreaming && !isMuted ? value : 0.04;
          const barHeight = Math.max(4, Math.min(SVG_HEIGHT, activeVal * SVG_HEIGHT));
          const x = idx * (BAR_WIDTH + BAR_GAP);
          const y = (SVG_HEIGHT - barHeight) / 2;

          let fill: string = Colors.border;
          if (isStreaming && !isMuted) {
            fill = activeVal > 0.78 ? Colors.meterClip : activeVal > 0.45 ? Colors.accent : '#3461C2';
          }

          return (
            <Rect
              key={idx}
              x={x}
              y={y}
              width={BAR_WIDTH}
              height={barHeight}
              rx={2.5}
              fill={fill}
            />
          );
        })}
      </Svg>

      <View style={styles.meterRow}>
        <View style={styles.meterTrack}>
          <View
            style={[
              styles.meterFill,
              {
                width: `${meterPercent}%`,
                backgroundColor:
                  meterPercent > 85
                    ? Colors.meterClip
                    : meterPercent > 65
                    ? Colors.meterPeak
                    : Colors.accent,
              },
            ]}
          />
        </View>
        <Text style={styles.dbText}>{formattedDb}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 14,
    width: '100%',
    paddingHorizontal: 24,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: 288,
  },
  meterTrack: {
    flex: 1,
    height: 3,
    backgroundColor: Colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 2,
  },
  dbText: {
    fontFamily: Typography.monoFamily,
    fontSize: 11,
    color: Colors.textSecondary,
    width: 74,
    textAlign: 'right',
  },
});

