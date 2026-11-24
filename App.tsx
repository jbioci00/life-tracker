import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as repo from './src/db';
import { daysBack, greeting, localDay, longDate } from './src/date';
import { tap } from './src/haptics';
import Checkin from './src/Checkin';
import Summary from './src/Summary';
import { sleepHours } from './src/questions';
import Dashboard from './src/Dashboard';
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

function Today({ db, onEdit }: { db: DB; onEdit: (d: string) => void }) {
  const today = localDay();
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
      <Dashboard db={db} onEdit={onEdit} />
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

function History({ db, onEdit }: { db: DB; onEdit: (d: string) => void }) {
  const days = daysBack(14).reverse();
  const list = alive(db.entries);
  const answersOf = (d: string) => list.find((e) => e.date === d)?.answers;
  const [sel, setSel] = useState(localDay());
  const series = (get: (a: Record<string, Answer>) => number | null) =>
    days.map((d) => { const a = answersOf(d); return a ? get(a) : null; });

  const charts = [
    { label: 'Hours of sleep', unit: ' h', colorOf: () => sectionColor('Sleep'), max: 10, values: series((a) => sleepHours(a.sleep_asleep, a.sleep_wake)) },
    { label: 'Mood', unit: '', colorOf: (v: number) => scaleColor(v), max: 10, values: series((a) => num(a.mood)) },
    { label: 'Calm', unit: '', colorOf: (v: number) => scaleColor(v), max: 10, values: series((a) => num(a.calm)) },
    { label: 'Energy', unit: '', colorOf: (v: number) => scaleColor(v), max: 10, values: series((a) => num(a.energy)) },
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
        <Pressable style={[s.btn, f2.ghost, { marginTop: 16, flex: 0 }]} onPress={() => { tap(); onEdit(sel); }}>
          <Text style={f2.ghostTxt}>{selAnswers ? 'Edit this day' : 'Fill in this day'}</Text>
        </Pressable>
      </Card>
      <Card title="Backup">
        <Text style={[s.mute, { marginBottom: 12 }]}>Export all your data as JSON and save it somewhere safe.</Text>
        <Pressable style={[s.btn, f2.ghost, { flex: 0 }]} onPress={() => { tap(); Share.share({ message: repo.exportJSON() }).catch(() => {}); }}>
          <Text style={f2.ghostTxt}>Export data</Text>
        </Pressable>
      </Card>
    </>
  );
}

export default function App() {
  const [db, setDb] = useState<DB | null>(null);
  const [tab, setTab] = useState<'today' | 'history'>('today');
  const [editDay, setEditDay] = useState<string | null>(null);
  useEffect(() => { repo.init().then(setDb); }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.screen}>
        <StatusBar style="dark" />
        <View style={st.tabs}>
          {(['today', 'history'] as const).map((t) => (
            <Pressable key={t} onPress={() => { tap(); setEditDay(null); setTab(t); }} style={[st.tab, tab === t && st.tabOn]}>
              <Text style={[st.tabTxt, tab === t && { color: C.accent }]}>{t === 'today' ? 'Today' : 'History'}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 720 }}>
            {!db ? <Text style={s.mute}>Loading…</Text> : editDay ? (
              <Checkin
                key={editDay}
                initial={alive(db.entries).find((e) => e.date === editDay)?.answers ?? {}}
                onCancel={() => setEditDay(null)}
                onSave={(answers) => repo.entries.save(editDay, answers).then((d) => { setDb(d); setEditDay(null); })}
              />
            ) : tab === 'today' ? <Today db={db} onEdit={setEditDay} /> : <History db={db} onEdit={setEditDay} />}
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
