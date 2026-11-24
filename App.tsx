import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as repo from './src/db';
import { daysBack, greeting, localDay, longDate } from './src/date';
import { tap } from './src/haptics';
import Checkin from './src/Checkin';
import Summary from './src/Summary';
import { QUESTIONS, sleepHours } from './src/questions';
import { C, Card, s, scaleColor, sectionColor } from './src/ui';
import type { Answer, DayEntry, DB } from './src/types';

const alive = <T extends { deletedAt: string | null }>(l: T[]) => l.filter((x) => !x.deletedAt);
const num = (v: Answer | undefined) => (typeof v === 'number' ? v : null);

// Broj uzastopnih dana s unosom (ako danas još nema unosa, broji od jučer)
function streak(entries: DayEntry[]): number {
  const have = new Set(alive(entries).map((e) => e.date));
  const d = new Date();
  if (!have.has(localDay(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (have.has(localDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// invert: visoka vrijednost je loša, pa je crvena
const METERS = [
  { label: 'Rested', id: 'rested', invert: false },
  { label: 'Mood', id: 'mood', invert: false },
  { label: 'Stress', id: 'stress', invert: true },
  { label: 'Tiredness', id: 'fatigue', invert: true },
  { label: 'Focus', id: 'focus', invert: false },
];

function Today({ db, setDb }: { db: DB; setDb: (d: DB) => void }) {
  const today = localDay();
  const entry = alive(db.entries).find((e) => e.date === today);
  const [checking, setChecking] = useState(false);

  if (checking) {
    return (
      <Checkin
        initial={entry?.answers ?? {}}
        onCancel={() => setChecking(false)}
        onSave={(answers) => repo.entries.save(today, answers).then((d) => { setDb(d); setChecking(false); })}
      />
    );
  }

  const a = entry?.answers;
  const hours = a ? sleepHours(a.sleep_asleep, a.sleep_wake) : null;
  const n = streak(db.entries);

  return (
    <>
      <View style={st.hero}>
        <Text style={st.date}>{longDate(today)}</Text>
        <Text style={st.greet}>{greeting()}</Text>
        {n > 0 && (
          <View style={st.chip}>
            <Text style={st.chipTxt}>{n} {n === 1 ? 'day' : 'days'} in a row</Text>
          </View>
        )}
      </View>

      {!a ? (
        <Card>
          <Text style={st.big}>How was your day?</Text>
          <Text style={s.mute}>{QUESTIONS.length} questions, one at a time. Just pick an answer.</Text>
          <Pressable style={[s.btn, { backgroundColor: C.accent, marginTop: 20, flex: 0 }]} onPress={() => { tap(); setChecking(true); }}>
            <Text style={s.btnTxt}>Start check-in</Text>
          </Pressable>
        </Card>
      ) : (
        <Card>
          <View style={st.sleepRow}>
            <Text style={[st.bigNum, { color: sectionColor('Sleep') }]}>{hours !== null ? `${hours} h` : '–'}</Text>
            <Text style={s.mute}>slept</Text>
          </View>
          {METERS.map((m) => {
            const v = num(a[m.id]);
            const color = v !== null ? scaleColor(v, m.invert) : C.line;
            return (
              <View key={m.id} style={st.meter}>
                <Text style={st.meterLabel}>{m.label}</Text>
                <View style={st.track}><View style={{ height: 10, borderRadius: 5, width: `${(v ?? 0) * 10}%`, backgroundColor: color }} /></View>
                <Text style={st.meterVal}>{v ?? '–'}</Text>
              </View>
            );
          })}
          <Pressable style={[s.btn, f2.ghost, { marginTop: 18, flex: 0 }]} onPress={() => { tap(); setChecking(true); }}>
            <Text style={f2.ghostTxt}>Edit entry</Text>
          </Pressable>
        </Card>
      )}
    </>
  );
}

// 14 stupaca, najstariji lijevo. Dodir na stupac odabire dan.
function MiniBars({ label, unit = '', colorOf, max, days, values, sel, onSel }: {
  label: string; unit?: string; colorOf: (v: number) => string; max: number; days: string[];
  values: (number | null)[]; sel: string; onSel: (d: string) => void;
}) {
  const si = days.indexOf(sel);
  const sv = si >= 0 ? values[si] : null;
  return (
    <View style={{ marginBottom: 20 }}>
      <View style={st.chartHead}>
        <Text style={st.chartLabel}>{label}</Text>
        <Text style={[st.chartVal, { color: sv !== null ? colorOf(sv) : C.mute }]}>{sv !== null ? `${sv}${unit}` : '–'}</Text>
      </View>
      <View style={st.bars}>
        {days.map((d, i) => {
          const v = values[i];
          const on = d === sel;
          return (
            <Pressable key={d} onPress={() => { tap(); onSel(d); }} style={st.col}>
              {v === null ? (
                <View style={[st.dot, on && { backgroundColor: C.mute }]} />
              ) : (
                <View style={{ width: '100%', borderRadius: 5, height: `${Math.max(6, Math.min(100, (v / max) * 100))}%`, backgroundColor: on ? colorOf(v) : colorOf(v) + '88' }} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function History({ db }: { db: DB }) {
  const days = daysBack(14).reverse();
  const list = alive(db.entries);
  const answersOf = (d: string) => list.find((e) => e.date === d)?.answers;
  const [sel, setSel] = useState(localDay());
  const series = (get: (a: Record<string, Answer>) => number | null) =>
    days.map((d) => { const a = answersOf(d); return a ? get(a) : null; });

  const charts = [
    { label: 'Hours of sleep', unit: ' h', colorOf: () => sectionColor('Sleep'), max: 10, values: series((a) => sleepHours(a.sleep_asleep, a.sleep_wake)) },
    { label: 'Mood', unit: '', colorOf: (v: number) => scaleColor(v), max: 10, values: series((a) => num(a.mood)) },
    { label: 'Stress', unit: '', colorOf: (v: number) => scaleColor(v, true), max: 10, values: series((a) => num(a.stress)) },
    { label: 'Tiredness', unit: '', colorOf: (v: number) => scaleColor(v, true), max: 10, values: series((a) => num(a.fatigue)) },
  ];
  const selAnswers = answersOf(sel);

  return (
    <>
      <Card title="Last 14 days">
        {charts.map((c) => <MiniBars key={c.label} {...c} days={days} sel={sel} onSel={setSel} />)}
        <Text style={s.mute}>Tap a bar to see that day.</Text>
      </Card>
      <Card title={longDate(sel)}>
        {selAnswers ? <Summary answers={selAnswers} /> : <Text style={s.mute}>No entry for that day.</Text>}
      </Card>
    </>
  );
}

export default function App() {
  const [db, setDb] = useState<DB | null>(null);
  const [tab, setTab] = useState<'today' | 'history'>('today');
  useEffect(() => { repo.init().then(setDb); }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.screen}>
        <StatusBar style="dark" />
        <View style={st.tabs}>
          {(['today', 'history'] as const).map((t) => (
            <Pressable key={t} onPress={() => { tap(); setTab(t); }} style={[st.tab, tab === t && st.tabOn]}>
              <Text style={[st.tabTxt, tab === t && { color: C.accent }]}>{t === 'today' ? 'Today' : 'History'}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 720 }}>
            {!db ? <Text style={s.mute}>Loading…</Text> : tab === 'today' ? <Today db={db} setDb={setDb} /> : <History db={db} />}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const f2 = StyleSheet.create({
  ghost: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
  ghostTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
});

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  tabs: { flexDirection: 'row', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.card },
  tab: { paddingVertical: 14, paddingHorizontal: 28, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.accent },
  tabTxt: { fontSize: 16, fontWeight: '600', color: C.mute },
  hero: { paddingVertical: 20, paddingHorizontal: 4 },
  date: { fontSize: 15, color: C.mute, marginBottom: 4 },
  greet: { fontSize: 34, fontWeight: '800', color: C.ink, letterSpacing: -0.8 },
  chip: { alignSelf: 'flex-start', marginTop: 12, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.accent + '1F' },
  chipTxt: { color: C.accent, fontWeight: '700', fontSize: 14 },
  big: { fontSize: 26, fontWeight: '800', color: C.ink, letterSpacing: -0.4, marginBottom: 8 },
  sleepRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 16 },
  bigNum: { fontSize: 44, fontWeight: '800', letterSpacing: -1 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  meterLabel: { width: 100, color: C.ink, fontSize: 15, fontWeight: '600' },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: C.line, overflow: 'hidden' },
  meterVal: { width: 24, textAlign: 'right', color: C.ink, fontWeight: '700', fontSize: 15 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  chartLabel: { color: C.ink, fontWeight: '700', fontSize: 15 },
  chartVal: { fontWeight: '800', fontSize: 18 },
  bars: { flexDirection: 'row', height: 72, gap: 4, alignItems: 'flex-end' },
  col: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  dot: { width: '100%', height: 3, borderRadius: 2, backgroundColor: C.line },
});
