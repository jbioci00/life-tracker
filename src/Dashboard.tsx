import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Summary from './Summary';
import WeightCard from './WeightCard';
import { daysBack, localDay, longDate } from './date';
import { tap } from './haptics';
import { CATS, CAT_LABEL, avg, dayScore, sectionScore } from './score';
import { C, Card, s, scaleColor, sectionColor } from './ui';
import type { DB } from './types';

const fmt = (n: number | null) => (n === null ? '–' : n.toFixed(1));

export default function Dashboard({ db, onEdit }: { db: DB; onEdit: (day: string) => void }) {
  const days = daysBack(14).reverse();
  const [sel, setSel] = useState(localDay());
  const ans = (d: string) => db.entries.find((e) => !e.deletedAt && e.date === d)?.answers;
  const score = (d: string, cat?: string) => {
    const a = ans(d);
    return a ? (cat ? sectionScore(cat, a) : dayScore(a)) : null;
  };
  const i = days.indexOf(sel);
  const cur = score(sel);
  const prev = avg(days.slice(Math.max(0, i - 7), i).map((d) => score(d)));
  const delta = cur !== null && prev !== null ? cur - prev : null;
  const week = days.slice(-7);
  const a = ans(sel);

  return (
    <>
      <Card>
        <View style={st.top}>
          <View style={[st.ring, { borderColor: cur !== null ? scaleColor(cur) : C.line }]}>
            <Text style={st.ringNum}>{fmt(cur)}</Text>
            <Text style={s.mute}>/ 10</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.title}>{sel === localDay() ? 'Today' : longDate(sel)}</Text>
            <Text style={s.mute}>
              {delta === null ? 'Day score' : `${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta).toFixed(1)} vs previous 7 days`}
            </Text>
          </View>
        </View>
      </Card>

      <View style={st.grid}>
        {CATS.map((c) => (
          <View key={c} style={[s.card, st.cat]}>
            <Text style={{ color: sectionColor(c), fontWeight: '700', fontSize: 15 }}>{CAT_LABEL[c]}</Text>
            <Text style={st.catNum}>{fmt(score(sel, c))}</Text>
            <View style={st.spark}>
              {week.map((d) => {
                const v = score(d, c);
                return <View key={d} style={{ flex: 1, height: `${v === null ? 6 : v * 10}%`, borderRadius: 3, backgroundColor: v === null ? C.line : scaleColor(v) + (d === sel ? '' : '88') }} />;
              })}
            </View>
          </View>
        ))}
      </View>

      <WeightCard db={db} />

      <Card title="Last 14 days">
        {CATS.map((c) => (
          <View key={c} style={st.hmRow}>
            <Text style={st.hmLabel}>{CAT_LABEL[c]}</Text>
            {days.map((d) => {
              const v = score(d, c);
              return (
                <Pressable key={d} onPress={() => { tap(); setSel(d); }} style={[st.cell, { backgroundColor: v === null ? C.line : scaleColor(v) }, d === sel && st.cellOn]} />
              );
            })}
          </View>
        ))}
        <View style={st.hmRow}>
          <Text style={st.hmLabel} />
          {days.map((d) => <Text key={d} style={[st.dayNum, d === sel && { color: C.ink, fontWeight: '800' }]}>{Number(d.slice(8))}</Text>)}
        </View>
        <Text style={[s.mute, { marginTop: 8 }]}>Tap a day to see it. Grey = no entry.</Text>
      </Card>

      <Card title={longDate(sel)}>
        {a ? <Summary answers={a} /> : <Text style={s.mute}>No entry for this day yet.</Text>}
        <Pressable style={[s.btn, { backgroundColor: C.accent, marginTop: 18, flex: 0 }]} onPress={() => { tap(); onEdit(sel); }}>
          <Text style={s.btnTxt}>{a ? 'Edit this day' : sel === localDay() ? 'Start check-in' : 'Fill in this day'}</Text>
        </Pressable>
      </Card>
    </>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  ring: { width: 112, height: 112, borderRadius: 56, borderWidth: 10, alignItems: 'center', justifyContent: 'center' },
  ringNum: { fontSize: 32, fontWeight: '800', color: C.ink, letterSpacing: -1 },
  title: { fontSize: 24, fontWeight: '800', color: C.ink, marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 2 },
  cat: { width: '48%', flexGrow: 1, marginBottom: 0 },
  catNum: { fontSize: 34, fontWeight: '800', color: C.ink, letterSpacing: -1, marginVertical: 6 },
  spark: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 36 },
  hmRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 3 },
  hmLabel: { width: 62, color: C.mute, fontSize: 12, fontWeight: '600' },
  cell: { flex: 1, aspectRatio: 1, borderRadius: 5 },
  cellOn: { borderWidth: 2, borderColor: C.ink },
  dayNum: { flex: 1, textAlign: 'center', fontSize: 10, color: C.mute },
});
