import { Alert, Platform, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';
import * as repo from './db';
import { tap } from './haptics';
import { PROFILES, enabledIds } from './plan';
import { QUESTIONS } from './questions';
import { C, Card, s } from './ui';
import type { DB, Settings as Prefs } from './types';

const WEEK = [
  { d: 1, l: 'Mon' }, { d: 2, l: 'Tue' }, { d: 3, l: 'Wed' }, { d: 4, l: 'Thu' },
  { d: 5, l: 'Fri' }, { d: 6, l: 'Sat' }, { d: 0, l: 'Sun' },
];
const sections = Array.from(new Set(QUESTIONS.map((q) => q.section)));

function confirmReset(onYes: () => void) {
  const msg = 'Delete ALL entries? This cannot be undone. Export a backup first.';
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) onYes();
  } else {
    Alert.alert('Delete all data', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onYes },
    ]);
  }
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={[st.chip, on && { backgroundColor: C.accent, borderColor: C.accent }]}>
      <Text style={[st.chipTxt, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export default function Settings({ db, setDb }: { db: DB; setDb: (d: DB) => void }) {
  const p = db.settings;
  const set = (patch: Partial<Prefs>) => repo.settings.update(patch).then(setDb);
  const on = enabledIds(p);
  const all = QUESTIONS.map((q) => q.id);

  const toggleQ = (id: string) => {
    const next = on.includes(id) ? on.filter((x) => x !== id) : [...on, id];
    set({ enabled: all.filter((x) => next.includes(x)) });
  };
  const toggleDay = (d: number) =>
    set({ workDays: p.workDays.includes(d) ? p.workDays.filter((x) => x !== d) : [...p.workDays, d] });

  return (
    <>
      <Card title="Starting point">
        <Text style={[s.mute, { marginBottom: 12 }]}>Replace your question list with a ready-made set. Your past answers are kept.</Text>
        <View style={st.wrap}>
          {PROFILES.map((x) => <Chip key={x.id} label={x.name} on={false} onPress={() => set({ enabled: x.ids })} />)}
        </View>
      </Card>

      <Card title="Questions">
        {sections.map((sec) => (
          <View key={sec} style={{ marginBottom: 10 }}>
            <Text style={{ color: C.mute, fontWeight: '700', fontSize: 13, marginBottom: 2 }}>{sec.toUpperCase()}</Text>
            {QUESTIONS.filter((q) => q.section === sec).map((q) => (
              <View key={q.id} style={st.switchRow}>
                <Text style={{ color: C.ink, fontSize: 15, fontWeight: '600', flex: 1 }}>{q.label}</Text>
                <Switch value={on.includes(q.id)} onValueChange={() => { tap(); toggleQ(q.id); }} trackColor={{ false: C.line, true: C.accent }} />
              </View>
            ))}
          </View>
        ))}
      </Card>

      <Card title="Work and study days">
        <Text style={[s.mute, { marginBottom: 12 }]}>“Work” and “Study” are only asked on these days.</Text>
        <View style={st.wrap}>
          {WEEK.map((w) => <Chip key={w.d} label={w.l} on={p.workDays.includes(w.d)} onPress={() => toggleDay(w.d)} />)}
        </View>
      </Card>

      <Card title="Weighing">
        <Text style={[s.mute, { marginBottom: 12 }]}>How often should the weight question appear?</Text>
        <View style={st.wrap}>
          <Chip label="Every day" on={p.weighDay === null} onPress={() => set({ weighDay: null })} />
          {WEEK.map((w) => <Chip key={w.d} label={w.l} on={p.weighDay === w.d} onPress={() => set({ weighDay: w.d })} />)}
        </View>
      </Card>

      <Card title="Backup">
        <Text style={[s.mute, { marginBottom: 12 }]}>Export all your data as JSON and save it somewhere safe.</Text>
        <Pressable style={[s.btn, st.ghost, { flex: 0 }]} onPress={() => { tap(); Share.share({ message: repo.exportJSON() }).catch(() => {}); }}>
          <Text style={st.ghostTxt}>Export data</Text>
        </Pressable>
        <Pressable style={[s.btn, st.ghost, { flex: 0, marginTop: 10 }]} onPress={() => { tap(); set({ onboarded: false }); }}>
          <Text style={st.ghostTxt}>Show the welcome screen again</Text>
        </Pressable>
        <Pressable
          style={[s.btn, st.ghost, { flex: 0, marginTop: 10, borderColor: '#D0393B' }]}
          onPress={() => { tap(); confirmReset(() => repo.reset().then(setDb)); }}>
          <Text style={[st.ghostTxt, { color: '#D0393B' }]}>Delete all data</Text>
        </Pressable>
      </Card>
    </>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
  chipTxt: { color: C.ink, fontWeight: '700', fontSize: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  ghost: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
  ghostTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
});
