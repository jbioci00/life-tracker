import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { advice, bestWorst, insights, overall, periodStats } from './stats';
import { CATS, CAT_LABEL } from './score';
import { longDate } from './date';
import { tap } from './haptics';
import { C, Card, Row, s, scaleColor, sectionColor } from './ui';
import type { DB } from './types';

const fmt = (n: number | null) => (n === null ? '–' : n.toFixed(1));

function Bar({ v }: { v: number | null }) {
  return (
    <View style={st.track}>
      <View style={{ height: 8, borderRadius: 4, width: `${(v ?? 0) * 10}%`, backgroundColor: v === null ? C.line : scaleColor(v) }} />
    </View>
  );
}

// Strelica promjene u odnosu na prethodno razdoblje (neutralna boja, ne sudi)
function Delta({ now, prev }: { now: number | null; prev: number | null }) {
  if (now === null || prev === null || Math.abs(now - prev) < 0.2) return <Text style={st.delta} />;
  return <Text style={st.delta}>{now > prev ? '↑' : '↓'} {Math.abs(now - prev).toFixed(1)}</Text>;
}

export default function Insights({ db }: { db: DB }) {
  const [n, setN] = useState(7);
  const total = overall(db, n);
  const stats = periodStats(db, n);
  const tips = advice(db, n);
  const list = insights(db);
  const bw = bestWorst(db);
  const count = db.entries.filter((e) => !e.deletedAt).length;

  return (
    <>
      <View style={st.chips}>
        {[7, 30].map((d) => (
          <Pressable key={d} onPress={() => { tap(); setN(d); }} style={[st.chip, n === d && { backgroundColor: C.accent, borderColor: C.accent }]}>
            <Text style={[st.chipTxt, n === d && { color: '#fff' }]}>Last {d} days</Text>
          </Pressable>
        ))}
      </View>

      <Card title="Overall">
        {total.count === 0 ? (
          <Text style={s.mute}>No entries in this period yet.</Text>
        ) : (
          <>
            <View style={st.top}>
              <Text style={[st.big, { color: total.now !== null ? scaleColor(total.now) : C.mute }]}>{fmt(total.now)}</Text>
              <View>
                <Text style={st.bigSub}>average day score / 10</Text>
                <Text style={s.mute}>{total.count} {total.count === 1 ? 'entry' : 'entries'}{total.prev !== null ? `, previous period ${fmt(total.prev)}` : ''}</Text>
              </View>
            </View>
            {total.cats.map((c) => (
              <View key={c.cat} style={st.line}>
                <Text style={[st.lineLabel, { color: sectionColor(c.cat) }]}>{c.label}</Text>
                <Bar v={c.now} />
                <Text style={st.lineVal}>{fmt(c.now)}</Text>
                <Delta now={c.now} prev={c.prev} />
              </View>
            ))}
          </>
        )}
      </Card>

      <Card title="Averages by question">
        {CATS.map((cat) => {
          const rows = stats.filter((x) => x.section === cat).sort((a, b) => (a.score ?? 99) - (b.score ?? 99));
          return (
            <View key={cat} style={{ marginBottom: 14 }}>
              <Text style={{ color: sectionColor(cat), fontWeight: '700', fontSize: 15, marginBottom: 4 }}>{CAT_LABEL[cat]}</Text>
              {rows.map((x) => (
                <View key={x.id} style={st.line}>
                  <Text style={st.qLabel} numberOfLines={1}>{x.label}</Text>
                  <Bar v={x.score} />
                  <Text style={st.lineVal}>{fmt(x.score)}</Text>
                  <Delta now={x.score} prev={x.prev} />
                </View>
              ))}
              {rows.filter((x) => x.raw !== null).map((x) => (
                <Text key={x.id} style={st.raw}>{x.label}: {x.raw!.toFixed(1)} {x.unit}</Text>
              ))}
            </View>
          );
        })}
        <Text style={[s.mute, { fontSize: 13 }]}>Weakest first. Arrows compare with the previous {n} days. Scores are 1-10, 10 is always good.</Text>
      </Card>

      <Card title="How to improve">
        {total.count < 3 ? (
          <Text style={s.mute}>Advice appears after 3 entries in this period.</Text>
        ) : tips.length === 0 ? (
          <Text style={s.mute}>Nothing is below 6.5 in this period. Keep it up.</Text>
        ) : (
          tips.map((t) => (
            <View key={t.id} style={{ marginBottom: 16 }}>
              <Text style={{ color: C.ink, fontWeight: '800', fontSize: 16, marginBottom: 4 }}>
                {t.label} <Text style={{ color: scaleColor(t.score) }}>{t.score.toFixed(1)}</Text>
              </Text>
              <Text style={st.body}>{t.tip}</Text>
              {t.link ? <Text style={[s.mute, { marginTop: 6 }]}>Your data: {t.link}</Text> : null}
            </View>
          ))
        )}
        <Text style={[s.mute, { fontSize: 13 }]}>General everyday tips, not medical advice.</Text>
      </Card>

      {bw && (
        <Card title="Last 30 days">
          <Row label="Best day" value={`${longDate(bw.best.d)} (${bw.best.v.toFixed(1)})`} />
          <Row label="Toughest day" value={`${longDate(bw.worst.d)} (${bw.worst.v.toFixed(1)})`} />
        </Card>
      )}

      <Card title="What affects you">
        {list.length === 0 ? (
          <Text style={s.mute}>
            {count < 7 ? `Patterns show up after 7 entries. You have ${count}.` : 'No clear patterns yet. Keep logging.'}
          </Text>
        ) : (
          list.map((i, k) => (
            <Text key={k} style={st.body}>
              {i.diff > 0 ? '↑ ' : '↓ '}
              {i.text}
            </Text>
          ))
        )}
        <Text style={[s.mute, { fontSize: 13 }]}>These are patterns in your data, not proof of cause.</Text>
      </Card>
    </>
  );
}

const st = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
  chipTxt: { color: C.ink, fontWeight: '700', fontSize: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  big: { fontSize: 44, fontWeight: '800', letterSpacing: -1 },
  bigSub: { color: C.ink, fontWeight: '700', fontSize: 15 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  lineLabel: { width: 84, fontWeight: '700', fontSize: 14 },
  qLabel: { width: 118, color: C.ink, fontSize: 14, fontWeight: '600' },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  lineVal: { width: 30, textAlign: 'right', color: C.ink, fontWeight: '700', fontSize: 14 },
  delta: { width: 44, color: C.mute, fontSize: 12 },
  raw: { color: C.mute, fontSize: 13, marginTop: 2 },
  body: { color: C.ink, fontSize: 15, lineHeight: 22, marginBottom: 12 },
});
