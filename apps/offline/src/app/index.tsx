import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Stack } from 'expo-router';
import { runDeviceChecks } from '../self-check/device-checks';
import { runEngineChecks } from '../self-check/engine-checks';
import type { CheckResult } from '../self-check/types';

// Phase O0 Self-check (docs/offline/plan.md). A developer screen, not product UI: its English labels
// are not app text, so they skip i18n (apps/offline/CLAUDE.md).

const palette = {
  light: { bg: '#F7F7F8', card: '#FFFFFF', text: '#16181D', muted: '#5D6370', ok: '#2B8A3E', bad: '#C92A2A', primary: '#3B5BDB', onPrimary: '#FFFFFF' },
  dark: { bg: '#0F1115', card: '#181B21', text: '#ECEEF2', muted: '#A0A6B2', ok: '#69DB7C', bad: '#FF8787', primary: '#7C95F5', onPrimary: '#0F1115' },
};

export default function SelfCheckScreen() {
  const c = palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const engine = useMemo(() => runEngineChecks(), []);
  const [device, setDevice] = useState<CheckResult[]>([]);
  const [step, setStep] = useState<string | null>(null);

  const all = [...engine, ...device];
  const passed = all.filter((r) => r.ok).length;

  async function run() {
    setDevice([]);
    try {
      setDevice(await runDeviceChecks(setStep));
    } finally {
      setStep(null);
    }
  }

  return (
    // "automatic": the iOS header is see-through, so the content starts below it, not behind it.
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: 'Self-check' }} />
      <Text style={[styles.summary, { color: c.text }]} testID="summary">
        {passed} / {all.length} ✓{device.length === 0 ? ' (device checks not run)' : ''}
      </Text>
      <Pressable
        onPress={run}
        disabled={step !== null}
        accessibilityRole="button"
        testID="run-device-checks"
        style={[styles.button, { backgroundColor: c.primary, opacity: step ? 0.5 : 1 }]}
      >
        <Text style={{ color: c.onPrimary, fontWeight: '600' }}>
          {step ? `Running: ${step}…` : 'Run device checks (~1 min)'}
        </Text>
      </Pressable>
      {all.map((r) => (
        <View key={r.id} style={[styles.row, { backgroundColor: c.card }]}>
          <Text style={[styles.title, { color: r.ok ? c.ok : c.bad }]}>
            {r.ok ? '✓' : '✗'} {r.id}
          </Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>{r.rule}</Text>
          <Text style={{ color: c.text, fontSize: 13 }} selectable>
            {r.detail}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10 },
  summary: { fontSize: 22, fontWeight: '700' },
  button: { padding: 14, borderRadius: 12, alignItems: 'center' },
  row: { padding: 12, borderRadius: 12, gap: 2 },
  title: { fontSize: 15, fontWeight: '600' },
});
