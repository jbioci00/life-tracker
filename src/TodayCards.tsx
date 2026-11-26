import { Pressable, StyleSheet, Text, View } from 'react-native';
import { longDate } from './date';
import { tap } from './haptics';
import type { Answer } from './types';
import { C, Card, StepBtn, s } from './ui';

const ghost = { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line };

// Check-in je uvijek pitanje po pitanje
export function EntryCard({ count, onStart }: { count: number; onStart: () => void }) {
  const mins = Math.max(1, Math.round((count * 4) / 60));
  return (
    <Card>
      <Text style={st.big}>How was your day?</Text>
      <Text style={[s.mute, { marginBottom: 14 }]}>{count} questions, one at a time. Slide to answer. About {mins} {mins === 1 ? 'minute' : 'minutes'}.</Text>
      <Pressable style={[s.btn, { backgroundColor: C.accent, flex: 0 }]} onPress={() => { tap(); onStart(); }}>
        <Text style={s.btnTxt}>Start check-in</Text>
      </Pressable>
    </Card>
  );
}

const COUNTERS = [
  { id: 'caffeine', emoji: '☕', label: 'Coffee or energy drinks' },
  { id: 'alcohol', emoji: '🍷', label: 'Alcoholic drinks' },
];

// Brojanje preko dana (točnije nego sjećanje navečer)
export function Counters({ answers, enabled, onChange }: {
  answers: Record<string, Answer>; enabled: string[]; onChange: (id: string, n: number) => void;
}) {
  const list = COUNTERS.filter((c) => enabled.includes(c.id));
  if (!list.length) return null;
  return (
    <Card title="Today so far">
      {list.map((c) => {
        const n = typeof answers[c.id] === 'number' ? (answers[c.id] as number) : 0;
        return (
          <View key={c.id} style={st.counter}>
            <Text style={{ fontSize: 24 }}>{c.emoji}</Text>
            <Text style={st.counterLabel}>{c.label}</Text>
            <StepBtn label="−" onPress={() => onChange(c.id, Math.max(0, n - 1))} />
            <Text style={st.counterVal}>{n}</Text>
            <StepBtn label="+" onPress={() => onChange(c.id, n + 1)} />
          </View>
        );
      })}
    </Card>
  );
}

// Propušteni dani (zadnja 3): otvara se isti check-in za taj dan
export function CatchUp({ days, onFill }: { days: string[]; onFill: (day: string) => void }) {
  return (
    <Card title="Missed a day?">
      {days.map((d) => (
        <View key={d} style={st.miss}>
          <Text style={{ color: C.ink, fontWeight: '600', fontSize: 15, flex: 1 }}>{longDate(d)}</Text>
          <Pressable style={[s.btn, ghost, { flex: 0, paddingVertical: 10, paddingHorizontal: 16 }]} onPress={() => { tap(); onFill(d); }}>
            <Text style={{ color: C.ink, fontWeight: '700' }}>Fill in</Text>
          </Pressable>
        </View>
      ))}
    </Card>
  );
}

export function HideCard({ label, onHide, onKeep }: { label: string; onHide: () => void; onKeep: () => void }) {
  return (
    <Card>
      <Text style={{ color: C.ink, fontWeight: '700', fontSize: 16, marginBottom: 6 }}>You keep skipping “{label}”</Text>
      <Text style={[s.mute, { marginBottom: 14 }]}>Hide it to make your check-in shorter? You can turn it back on in Settings.</Text>
      <View style={s.row}>
        <Pressable style={[s.btn, ghost]} onPress={() => { tap(); onKeep(); }}><Text style={{ color: C.ink, fontWeight: '700' }}>Keep it</Text></Pressable>
        <Pressable style={[s.btn, { backgroundColor: C.accent }]} onPress={() => { tap(); onHide(); }}><Text style={s.btnTxt}>Hide it</Text></Pressable>
      </View>
    </Card>
  );
}

export function SavedCard({ lines, onDone }: { lines: string[]; onDone: () => void }) {
  return (
    <Card>
      <Text style={st.big}>Saved ✓</Text>
      {lines.map((l, i) => <Text key={i} style={{ color: C.ink, fontSize: 16, lineHeight: 23, marginBottom: 8 }}>{l}</Text>)}
      <Pressable style={[s.btn, ghost, { marginTop: 6, flex: 0 }]} onPress={() => { tap(); onDone(); }}>
        <Text style={{ color: C.ink, fontWeight: '700', fontSize: 16 }}>Done</Text>
      </Pressable>
    </Card>
  );
}

const st = StyleSheet.create({
  big: { fontSize: 26, fontWeight: '800', color: C.ink, letterSpacing: -0.4, marginBottom: 8 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  counterLabel: { flex: 1, color: C.ink, fontWeight: '600', fontSize: 15 },
  miss: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  counterVal: { minWidth: 28, textAlign: 'center', fontSize: 22, fontWeight: '800', color: C.ink },
});
