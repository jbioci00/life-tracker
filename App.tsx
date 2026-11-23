import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as repo from './src/db';
import { daysBack, localDay } from './src/date';
import type { DB, HabitKind } from './src/types';

const C = {
  bg: '#F2F4F6',
  card: '#FFFFFF',
  ink: '#1B2733',
  mute: '#6B7885',
  line: '#DDE2E7',
  accent: '#1F6F8B',
  good: '#2F7D55',
  bad: '#B5482F',
};

type Act = (p: Promise<DB>) => void;
const alive = <T extends { deletedAt: string | null }>(l: T[]) => l.filter((x) => !x.deletedAt);

function Scale({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={s.row}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} style={[s.pill, value === n && s.pillOn]}>
          <Text style={[s.pillTxt, value === n && s.pillTxtOn]}>{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Stepper({ value, onChange, step = 1, min = 0, max = 99 }: {
  value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number;
}) {
  return (
    <View style={s.row}>
      <Pressable style={s.step} onPress={() => onChange(Math.max(min, value - step))}><Text style={s.stepTxt}>−</Text></Pressable>
      <Text style={s.stepVal}>{value}</Text>
      <Pressable style={s.step} onPress={() => onChange(Math.min(max, value + step))}><Text style={s.stepTxt}>+</Text></Pressable>
    </View>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Today({ db, act }: { db: DB; act: Act }) {
  const today = localDay();
  const mood = alive(db.moodLogs).find((l) => l.date === today);
  const sleep = alive(db.sleepLogs).find((l) => l.date === today);
  const habits = alive(db.habits);
  const logOf = (id: string) => alive(db.habitLogs).find((l) => l.habitId === id && l.date === today)?.value ?? 0;
  const [name, setName] = useState('');

  const add = (kind: HabitKind) => {
    const n = name.trim();
    if (!n) return;
    act(repo.habits.create(n, kind));
    setName('');
  };

  return (
    <>
      <Card title="Raspoloženje">
        <Text style={s.label}>Kako se osjećaš (1 loše, 5 odlično)</Text>
        <Scale value={mood?.mood ?? 0} onChange={(n) => act(repo.mood.set(today, { mood: n }))} />
        <Text style={s.label}>Energija</Text>
        <Scale value={mood?.energy ?? 0} onChange={(n) => act(repo.mood.set(today, { energy: n }))} />
      </Card>

      <Card title="San (sinoć)">
        <Text style={s.label}>Sati sna</Text>
        <Stepper value={sleep?.hours ?? 0} step={0.5} max={14} onChange={(n) => act(repo.sleep.set(today, { hours: n }))} />
        <Text style={s.label}>Kvaliteta sna</Text>
        <Scale value={sleep?.quality ?? 0} onChange={(n) => act(repo.sleep.set(today, { quality: n }))} />
      </Card>

      <Card title="Navike">
        {habits.length === 0 && <Text style={s.mute}>Još nema navika. Dodaj prvu ispod.</Text>}
        {habits.map((h) => {
          const v = logOf(h.id);
          return (
            <View key={h.id} style={s.habit}>
              <View style={{ flex: 1 }}>
                <Text style={s.habitName}>{h.name}</Text>
                <Text style={{ color: h.kind === 'good' ? C.good : C.bad, fontSize: 12 }}>
                  {h.kind === 'good' ? 'dobra navika' : 'loša navika'}
                </Text>
              </View>
              {h.kind === 'good' ? (
                <Pressable
                  onPress={() => act(repo.habitLogs.set(h.id, today, v ? 0 : 1))}
                  style={[s.check, v ? { backgroundColor: C.good, borderColor: C.good } : null]}>
                  <Text style={{ color: v ? '#fff' : C.mute, fontWeight: '700' }}>{v ? '✓' : ''}</Text>
                </Pressable>
              ) : (
                <Stepper value={v} onChange={(n) => act(repo.habitLogs.set(h.id, today, n))} />
              )}
              <Pressable onPress={() => act(repo.habits.remove(h.id))} style={{ paddingLeft: 12 }}>
                <Text style={{ color: C.mute }}>✕</Text>
              </Pressable>
            </View>
          );
        })}
        <View style={[s.row, { marginTop: 12 }]}>
          <TextInput value={name} onChangeText={setName} placeholder="Nova navika (npr. Šetnja, Kava)" placeholderTextColor={C.mute} style={s.input} />
        </View>
        <View style={[s.row, { marginTop: 8 }]}>
          <Pressable style={[s.btn, { backgroundColor: C.good }]} onPress={() => add('good')}><Text style={s.btnTxt}>Dodaj dobru</Text></Pressable>
          <Pressable style={[s.btn, { backgroundColor: C.bad }]} onPress={() => add('bad')}><Text style={s.btnTxt}>Dodaj lošu</Text></Pressable>
        </View>
      </Card>
    </>
  );
}

function History({ db }: { db: DB }) {
  const habits = alive(db.habits);
  const good = habits.filter((h) => h.kind === 'good');
  const bad = habits.filter((h) => h.kind === 'bad');
  return (
    <Card title="Zadnjih 14 dana">
      {daysBack(14).map((d) => {
        const m = alive(db.moodLogs).find((l) => l.date === d);
        const sl = alive(db.sleepLogs).find((l) => l.date === d);
        const logs = alive(db.habitLogs).filter((l) => l.date === d);
        const goodDone = good.filter((h) => logs.some((l) => l.habitId === h.id && l.value > 0)).length;
        const badCount = bad.reduce((sum, h) => sum + (logs.find((l) => l.habitId === h.id)?.value ?? 0), 0);
        return (
          <View key={d} style={s.hist}>
            <Text style={s.histDate}>{d.slice(5)}</Text>
            <Text style={s.histCell}>raspoloženje {m?.mood || '–'}</Text>
            <Text style={s.histCell}>san {sl?.hours ? `${sl.hours}h` : '–'}{sl?.quality ? ` (${sl.quality}/5)` : ''}</Text>
            <Text style={s.histCell}>dobre {goodDone}/{good.length}</Text>
            <Text style={s.histCell}>loše {badCount}</Text>
          </View>
        );
      })}
    </Card>
  );
}

export default function App() {
  const [db, setDb] = useState<DB | null>(null);
  const [tab, setTab] = useState<'today' | 'history'>('today');
  useEffect(() => { repo.init().then(setDb); }, []);
  const act: Act = (p) => { p.then(setDb); };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <StatusBar style="dark" />
        <View style={s.tabs}>
          {(['today', 'history'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, tab === t && s.tabOn]}>
              <Text style={[s.tabTxt, tab === t && { color: C.accent }]}>{t === 'today' ? 'Danas' : 'Povijest'}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 720 }}>
            {!db ? <Text style={s.mute}>Učitavanje…</Text> : tab === 'today' ? <Today db={db} act={act} /> : <History db={db} />}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  tabs: { flexDirection: 'row', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.card },
  tab: { paddingVertical: 14, paddingHorizontal: 28, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.accent },
  tabTxt: { fontSize: 16, fontWeight: '600', color: C.mute },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 10 },
  label: { fontSize: 14, color: C.mute, marginTop: 10, marginBottom: 6 },
  mute: { color: C.mute },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { flex: 1, maxWidth: 64, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: 'center' },
  pillOn: { backgroundColor: C.accent, borderColor: C.accent },
  pillTxt: { fontSize: 16, fontWeight: '600', color: C.ink },
  pillTxtOn: { color: '#fff' },
  step: { width: 40, height: 40, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 20, color: C.ink },
  stepVal: { minWidth: 36, textAlign: 'center', fontSize: 18, fontWeight: '700', color: C.ink },
  habit: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
  habitName: { fontSize: 16, color: C.ink, fontWeight: '600' },
  check: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 12, fontSize: 16, color: C.ink },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700' },
  hist: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
  histDate: { width: 52, fontWeight: '700', color: C.ink },
  histCell: { color: C.mute, fontSize: 13 },
});
