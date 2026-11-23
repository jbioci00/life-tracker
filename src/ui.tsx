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
  Spavanje: '#4C5BD4',
  Tijelo: '#13867A',
  Psiha: '#B8437A',
  Navike: '#A85F00',
  Poruka: '#5B6B82',
};
export const sectionColor = (name: string) => SECTION[name] ?? C.accent;

// Ljestvica 1-10: odabrana vrijednost je puna boja, niže su blago obojane.
// Ponovni dodir na odabranu vrijednost briše unos.
export function Scale({ value, onChange, color = C.accent }: {
  value: number | null; onChange: (n: number | null) => void; color?: string;
}) {
  return (
    <View style={s.scaleRow}>
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
        const on = value === n;
        const below = value !== null && n < value;
        return (
          <Pressable
            key={n}
            onPress={() => { tap(); onChange(on ? null : n); }}
            style={({ pressed }) => [
              s.pill,
              {
                borderColor: on ? color : below ? color + '55' : C.line,
                backgroundColor: on ? color : below ? color + '1F' : C.card,
              },
              pressed && { transform: [{ scale: 0.92 }] },
            ]}>
            <Text style={[s.pillTxt, below && { color }, on && { color: '#fff' }]}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 99, format }: {
  value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number; format?: (n: number) => string;
}) {
  return (
    <View style={s.row}>
      <Pressable style={({ pressed }) => [s.step, pressed && { transform: [{ scale: 0.92 }] }]} onPress={() => { tap(); onChange(Math.max(min, value - step)); }}>
        <Text style={s.stepTxt}>−</Text>
      </Pressable>
      <Text style={s.stepVal}>{format ? format(value) : value}</Text>
      <Pressable style={({ pressed }) => [s.step, pressed && { transform: [{ scale: 0.92 }] }]} onPress={() => { tap(); onChange(Math.min(max, value + step)); }}>
        <Text style={s.stepTxt}>+</Text>
      </Pressable>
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
  input: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, padding: 14, fontSize: 16, color: C.ink },
  btn: { flex: 1, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  sumVal: { color: C.ink, fontWeight: '600', fontSize: 15, flexShrink: 1, textAlign: 'right' },
});
