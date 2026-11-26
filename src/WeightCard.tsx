import { StyleSheet, Text, View } from 'react-native';
import { longDate } from './date';
import { weightInfo } from './stats';
import { C, Card, s, sectionColor } from './ui';
import type { DB } from './types';

// Kilaža nije dobra ni loša sama po sebi, pa je prikazana neutralno (bez crveno/zeleno).
// Važniji je trend (prosjek 7 dana) nego dnevna vrijednost, jer težina oscilira.
export default function WeightCard({ db }: { db: DB }) {
  const w = weightInfo(db);
  const vals = w.series.filter((v): v is number => v !== null);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const color = sectionColor('Body');

  return (
    <Card title="Weight">
      {w.latest === null ? (
        <Text style={s.mute}>Add your weight in the check-in to see your trend here.</Text>
      ) : (
        <>
          <View style={st.head}>
            <Text style={st.big}>{w.latest.toFixed(1)} kg</Text>
            <Text style={s.mute}>{w.latestDay ? longDate(w.latestDay) : ''}</Text>
          </View>
          <Text style={[s.mute, { marginBottom: 14 }]}>
            {w.avg7 !== null ? `7-day average ${w.avg7.toFixed(1)} kg` : 'Not enough data for an average yet'}
            {w.delta !== null ? `  ·  ${w.delta >= 0 ? '↑' : '↓'} ${Math.abs(w.delta).toFixed(1)} kg vs the week before` : ''}
          </Text>
          <View style={st.bars}>
            {w.series.map((v, i) => (
              <View
                key={w.days[i]}
                style={{
                  flex: 1,
                  height: v === null ? '6%' : `${25 + (hi === lo ? 40 : ((v - lo) / (hi - lo)) * 75)}%`,
                  borderRadius: 4,
                  backgroundColor: v === null ? C.line : color,
                }}
              />
            ))}
          </View>
          <Text style={[s.mute, { fontSize: 13, marginTop: 10 }]}>Daily weight moves up and down with water and food. Watch the trend, not single days.</Text>
        </>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 },
  big: { fontSize: 34, fontWeight: '800', color: C.ink, letterSpacing: -1 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 64 },
});
