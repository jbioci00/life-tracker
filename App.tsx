import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as repo from './src/db';
import { daysBack, greeting, localDay, longDate } from './src/date';
import { tap } from './src/haptics';
import Checkin from './src/Checkin';
import Summary from './src/Summary';
import Dashboard from './src/Dashboard';
import Insights from './src/Insights';
import Onboarding from './src/Onboarding';
import Settings from './src/Settings';
import { CatchUp, Counters, EntryCard, HideCard, SavedCard } from './src/TodayCards';
import { activeQuestions, enabledIds, isLogged, missedDays, suggestHide } from './src/plan';
import { QUESTIONS, sleepHours } from './src/questions';
import { lastWeight, nugget } from './src/stats';
import { C, Card, s, scaleColor, sectionColor } from './src/ui';
import type { Answer, DayEntry, DB } from './src/types';

type Answers = Record<string, Answer>;
type Tab = 'today' | 'history' | 'insights' | 'settings';
type Editor = { day: string };

const alive = <T extends { deletedAt: string | null }>(l: T[]) => l.filter((x) => !x.deletedAt);
const num = (v: Answer | undefined) => (typeof v === 'number' ? v : null);

// Broj uzastopnih dana s unosom (ako danas još nema unosa, broji od jučer).
// Dan s običnim brojačem (kava, piće) bez ijednog odgovora ne računa se.
function streak(entries: DayEntry[]): number {
  const have = new Set(alive(entries).filter((e) => isLogged(e.answers)).map((e) => e.date));
  const d = new Date();
  if (!have.has(localDay(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (have.has(localDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function Today({ db, setDb, saved, clearSaved, setEditor }: {
  db: DB; setDb: (d: DB) => void; saved: string[] | null; clearSaved: () => void; setEditor: (e: Editor) => void;
}) {
  const today = localDay();
  const a = alive(db.entries).find((e) => e.date === today)?.answers ?? {};
  const active = activeQuestions(db.settings, today, a);
  const n = streak(db.entries);
  const missed = missedDays(db);
  const hideId = suggestHide(db.settings);
  const hideLabel = QUESTIONS.find((q) => q.id === hideId)?.label ?? '';
  const sk = db.settings.skips;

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

      {saved && <SavedCard lines={saved} onDone={clearSaved} />}

      {!isLogged(a) && (
        <EntryCard count={active.length} onStart={() => setEditor({ day: today })} />
      )}

      <Counters answers={a} enabled={enabledIds(db.settings)} onChange={(id, v) => repo.entries.patch(today, { [id]: v }).then(setDb)} />

      {missed.length > 0 && <CatchUp days={missed} onFill={(d) => setEditor({ day: d })} />}

      {hideId && (
        <HideCard
          label={hideLabel}
          onHide={() => repo.settings.update({ enabled: enabledIds(db.settings).filter((x) => x !== hideId), skips: { ...sk, [hideId]: 0 } }).then(setDb)}
          onKeep={() => repo.settings.update({ skips: { ...sk, [hideId]: -10 } }).then(setDb)}
        />
      )}

      <Dashboard db={db} onEdit={(d) => setEditor({ day: d })} />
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
    </>
  );
}

// Check-in za jedan dan, pitanje po pitanje
function EditorScreen({ db, editor, setEditor, onSave }: {
  db: DB; editor: Editor; setEditor: (e: Editor | null) => void; onSave: (day: string, a: Answers) => void;
}) {
  const { day } = editor;
  const existing: Answers = alive(db.entries).find((e) => e.date === day)?.answers ?? {};
  return (
    <Checkin
      key={day}
      questions={activeQuestions(db.settings, day, existing)}
      initial={existing}
      defaults={{ weight: lastWeight(db, day) }}
      onSave={(a) => onSave(day, a)}
      onCancel={() => setEditor(null)}
    />
  );
}

export default function App() {
  const [db, setDb] = useState<DB | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [saved, setSaved] = useState<string[] | null>(null);
  useEffect(() => { repo.init().then(setDb); }, []);

  const finish = async (day: string, answers: Answers) => {
    if (!db) return;
    let next = await repo.entries.save(day, answers);
    if (day === localDay()) {
      const asked = activeQuestions(db.settings, day, {}).map((q) => q.id).filter((id) => id !== 'note');
      next = await repo.settings.recordSkips(asked, answers);
    }
    setDb(next);
    setEditor(null);
    setTab('today');
    setSaved(nugget(next, day));
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'history', label: 'History' },
    { id: 'insights', label: 'Insights' },
    { id: 'settings', label: 'Settings' },
  ];

  let body;
  if (!db) body = <Text style={s.mute}>Loading…</Text>;
  else if (!db.settings.onboarded) body = <Onboarding onPick={(ids) => repo.settings.update({ enabled: ids, onboarded: true }).then(setDb)} />;
  else if (editor) body = <EditorScreen db={db} editor={editor} setEditor={setEditor} onSave={finish} />;
  else if (tab === 'today') body = <Today db={db} setDb={setDb} saved={saved} clearSaved={() => setSaved(null)} setEditor={setEditor} />;
  else if (tab === 'history') body = <History db={db} onEdit={(d) => setEditor({ day: d })} />;
  else if (tab === 'insights') body = <Insights db={db} />;
  else body = <Settings db={db} setDb={setDb} />;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.screen}>
        <StatusBar style="auto" />
        <View style={st.tabs}>
          {TABS.map((t) => (
            <Pressable key={t.id} onPress={() => { tap(); setEditor(null); setTab(t.id); }} style={[st.tab, tab === t.id && st.tabOn]}>
              <Text style={[st.tabTxt, tab === t.id && { color: C.accent }]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 720 }}>{body}</View>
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
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.card },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.accent },
  tabTxt: { fontSize: 15, fontWeight: '600', color: C.mute },
  hero: { paddingVertical: 20, paddingHorizontal: 4 },
  date: { fontSize: 15, color: C.mute, marginBottom: 4 },
  greet: { fontSize: 34, fontWeight: '800', color: C.ink, letterSpacing: -0.8 },
  chip: { alignSelf: 'flex-start', marginTop: 12, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.accent + '1F' },
  chipTxt: { color: C.accent, fontWeight: '700', fontSize: 14 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  chartLabel: { color: C.ink, fontWeight: '700', fontSize: 15 },
  chartVal: { fontWeight: '800', fontSize: 18 },
  bars: { flexDirection: 'row', height: 72, gap: 4, alignItems: 'flex-end' },
  col: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  dot: { width: '100%', height: 3, borderRadius: 2, backgroundColor: C.line },
});
