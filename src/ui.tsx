import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tap } from './haptics';

export const C = {
  bg: '#EEF1F8',
  card: '#FFFFFF',
  ink: '#16213A',
  mute: '#667089',
  line: '#DCE1EE',
  accent: '#4C5BD4',
};

// Svaka sekcija ima svoju boju, pa se po boji vidi gdje si
export const SECTION: Record<string, string> = {
  Sleep: '#4C5BD4',
  Body: '#13867A',
  Mind: '#B8437A',
  Habits: '#A85F00',
  Message: '#5B6B82',
};
export const sectionColor = (name: string) => SECTION[name] ?? C.accent;

// Boja ocjene: loše = crveno, srednje = jantarno, dobro = zeleno.
// invert = true za stvari gdje je visoka vrijednost loša (stres, umor).
const STOPS = [[208, 57, 59], [188, 112, 16], [42, 148, 85]];
export function scaleColor(n: number, invert = false): string {
  const t0 = Math.min(1, Math.max(0, (n - 1) / 9));
  const t = invert ? 1 - t0 : t0;
  const seg = t < 0.5 ? 0 : 1;
  const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const a = STOPS[seg];
  const b = STOPS[seg + 1];
  return '#' + a.map((x, i) => Math.round(x + (b[i] - x) * u).toString(16).padStart(2, '0')).join('');
}

// Ljestvica 1-10. Ponovni dodir na odabranu vrijednost briše unos.
export function Scale({ value, onChange, invert = false }: {
  value: number | null; onChange: (n: number | null) => void; invert?: boolean;
}) {
  return (
    <View style={s.scaleRow}>
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
        const c = scaleColor(n, invert);
        const on = value === n;
        return (
          <Pressable
            key={n}
            onPress={() => { tap(); onChange(on ? null : n); }}
            style={({ pressed }) => [
              s.pill,
              { borderColor: on ? c : c + '66', backgroundColor: on ? c : c + '14' },
              on && { transform: [{ scale: 1.06 }] },
              pressed && { transform: [{ scale: 0.92 }] },
            ]}>
            <Text style={[s.pillTxt, on && { color: '#fff' }]}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function StepBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [s.step, pressed && { transform: [{ scale: 0.92 }] }]} onPress={() => { tap(); onPress(); }}>
      <Text style={s.stepTxt}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 99 }: {
  value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number;
}) {
  return (
    <View style={s.row}>
      <StepBtn label="−" onPress={() => onChange(Math.max(min, value - step))} />
      <Text style={s.stepVal}>{value}</Text>
      <StepBtn label="+" onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

// Vrijeme s prelaskom preko ponoći: 23:55 + 5 min = 00:00, a 00:00 - 5 min = 23:55
export function TimeStepper({ value, onChange, note }: { value: string; onChange: (t: string) => void; note?: string }) {
  const [h, m] = value.split(':').map(Number);
  const shift = (d: number) => {
    const t = (h * 60 + m + d + 1440) % 1440;
    onChange(`${pad(Math.floor(t / 60))}:${pad(t % 60)}`);
  };
  return (
    <View>
      <Text style={s.bigTime}>{pad(h)}:{pad(m)}</Text>
      <Text style={[s.mute, { textAlign: 'center', marginBottom: 12, minHeight: 20 }]}>{note ?? ' '}</Text>
      <View style={s.timeRow}>
        <Text style={s.timeLabel}>Hour</Text>
        <View style={s.row}><StepBtn label="−" onPress={() => shift(-60)} /><StepBtn label="+" onPress={() => shift(60)} /></View>
      </View>
      <View style={s.timeRow}>
        <Text style={s.timeLabel}>Minutes</Text>
        <View style={s.row}><StepBtn label="−" onPress={() => shift(-5)} /><StepBtn label="+" onPress={() => shift(5)} /></View>
      </View>
    </View>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      {title ? <Text style={s.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.sumRow}>
      <Text style={s.mute}>{label}</Text>
      <Text style={s.sumVal}>{value}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 20, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 12 },
  mute: { color: C.mute, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scaleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { width: 48, height: 52, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pillTxt: { fontSize: 17, fontWeight: '700', color: C.ink },
  step: { width: 48, height: 48, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 22, color: C.ink },
  stepVal: { minWidth: 44, textAlign: 'center', fontSize: 24, fontWeight: '700', color: C.ink },
  bigTime: { fontSize: 56, fontWeight: '800', color: C.ink, textAlign: 'center', letterSpacing: -1 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  timeLabel: { fontSize: 16, fontWeight: '600', color: C.ink },
  input: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, padding: 14, fontSize: 16, color: C.ink },
  btn: { flex: 1, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  sumVal: { color: C.ink, fontWeight: '600', fontSize: 15, flexShrink: 1, textAlign: 'right' },
});
