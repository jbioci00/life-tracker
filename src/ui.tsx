import { useRef, useState, type ReactNode } from 'react';
import { Appearance, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { tap } from './haptics';

// Tema se bira pri pokretanju aplikacije prema postavci mobitela.
// (Ako promijeniš temu mobitela, zatvori i ponovno otvori aplikaciju.)
export const DARK = Appearance.getColorScheme() === 'dark';

export const C = DARK
  ? { bg: '#0F1424', card: '#1A2138', ink: '#EEF1FA', mute: '#9AA3BD', line: '#2B3453', accent: '#6372E8' }
  : { bg: '#EEF1F8', card: '#FFFFFF', ink: '#16213A', mute: '#667089', line: '#DCE1EE', accent: '#4C5BD4' };

// Svaka sekcija ima svoju boju, pa se po boji vidi gdje si
export const SECTION: Record<string, string> = DARK
  ? { Sleep: '#8B97FF', Body: '#3FC4B3', Mind: '#E577A8', Habits: '#E0953A', Message: '#9AA8C2' }
  : { Sleep: '#4C5BD4', Body: '#13867A', Mind: '#B8437A', Habits: '#A85F00', Message: '#5B6B82' };
export const sectionColor = (name: string) => SECTION[name] ?? C.accent;

// Boja ocjene: loše = crveno, srednje = jantarno, dobro = zeleno.
// invert = true za stvari gdje je visoka vrijednost loša.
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

// Slajder 1-10 (bez dodatnog paketa): povuci ili dodirni traku. Velika brojka i ispuna mijenjaju
// boju s ocjenom, a svaki korak 1-10 daje laganu vibraciju. "Clear answer" vraća pitanje na neodgovoreno.
const THUMB = 34;
export function ScoreSlider({ value, onChange, invert = false }: {
  value: number | null; onChange: (n: number | null) => void; invert?: boolean;
}) {
  const [w, setW] = useState(0);
  const wRef = useRef(1);
  const cb = useRef(onChange);
  cb.current = onChange;
  const last = useRef<number | null>(value);
  last.current = value;

  const pick = (x: number) => {
    const span = Math.max(1, wRef.current - THUMB);
    const n = Math.min(10, Math.max(1, Math.round(((x - THUMB / 2) / span) * 9) + 1));
    if (n !== last.current) { last.current = n; tap(); cb.current(n); }
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e: any) => pick(e.nativeEvent.locationX),
      onPanResponderMove: (e: any) => pick(e.nativeEvent.locationX),
    }),
  ).current;

  const span = Math.max(0, w - THUMB);
  const pos = value === null ? span / 2 : ((value - 1) / 9) * span;
  const color = value === null ? C.mute : scaleColor(value, invert);

  return (
    <View>
      <View style={{ alignItems: 'center', marginBottom: 6 }}>
        <Text style={{ fontSize: 72, fontWeight: '800', color, letterSpacing: -2, lineHeight: 80 }}>{value ?? '–'}</Text>
        <Text style={s.mute}>{value === null ? 'Drag or tap the bar to answer' : 'out of 10'}</Text>
      </View>

      <View
        {...pan.panHandlers}
        onLayout={(e: any) => { wRef.current = e.nativeEvent.layout.width; setW(e.nativeEvent.layout.width); }}
        style={{ height: 70 }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          <View style={{ position: 'absolute', left: THUMB / 2, right: THUMB / 2, top: 22, height: 12, borderRadius: 6, backgroundColor: C.line }} />
          {value !== null && (
            <View style={{ position: 'absolute', left: THUMB / 2, top: 22, height: 12, borderRadius: 6, width: pos, backgroundColor: color }} />
          )}
          <View
            style={{
              position: 'absolute', left: pos, top: 28 - THUMB / 2, width: THUMB, height: THUMB, borderRadius: THUMB / 2,
              backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: color, opacity: value === null ? 0.45 : 1,
              shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3,
            }}
          />
          {Array.from({ length: 10 }, (_, i) => (
            <Text
              key={i}
              style={{
                position: 'absolute', top: 50, left: THUMB / 2 + (i / 9) * span - 10, width: 20, textAlign: 'center',
                fontSize: 12, fontWeight: value === i + 1 ? '800' : '500', color: value === i + 1 ? color : C.mute,
              }}>
              {i + 1}
            </Text>
          ))}
        </View>
      </View>

      {value !== null && (
        <Pressable onPress={() => { tap(); onChange(null); }} style={{ alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 12 }}>
          <Text style={{ color: C.mute, fontSize: 14 }}>Clear answer</Text>
        </Pressable>
      )}
    </View>
  );
}

export function StepBtn({ label, onPress }: { label: string; onPress: () => void }) {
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
const PRESETS = ['22:00', '23:00', '00:00', '01:00', '06:00', '07:00', '08:00', '09:00'];

// Vrijeme s prelaskom preko ponoći + brzi odabir (chipovi) + fino podešavanje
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
      <View style={s.chips}>
        {PRESETS.map((p) => (
          <Pressable key={p} onPress={() => { tap(); onChange(p); }} style={[s.chip, value === p && { backgroundColor: C.accent, borderColor: C.accent }]}>
            <Text style={[s.chipTxt, value === p && { color: '#fff' }]}>{p}</Text>
          </Pressable>
        ))}
      </View>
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

// Broj s decimalom (npr. kilaža): gore cijeli koraci, dolje desetinke
export function NumberStepper({ value, onChange, unit, min = 0, max = 999 }: {
  value: number; onChange: (n: number) => void; unit?: string; min?: number; max?: number;
}) {
  const shift = (d: number) => onChange(Math.min(max, Math.max(min, Math.round((value + d) * 10) / 10)));
  return (
    <View>
      <Text style={s.bigTime}>{value.toFixed(1)}{unit ? ` ${unit}` : ''}</Text>
      <View style={{ height: 16 }} />
      <View style={s.timeRow}>
        <Text style={s.timeLabel}>Whole {unit ?? ''}</Text>
        <View style={s.row}><StepBtn label="−" onPress={() => shift(-1)} /><StepBtn label="+" onPress={() => shift(1)} /></View>
      </View>
      <View style={s.timeRow}>
        <Text style={s.timeLabel}>Tenths</Text>
        <View style={s.row}><StepBtn label="−" onPress={() => shift(-0.1)} /><StepBtn label="+" onPress={() => shift(0.1)} /></View>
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 12 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: C.line },
  chipTxt: { color: C.ink, fontWeight: '600', fontSize: 14 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  timeLabel: { fontSize: 16, fontWeight: '600', color: C.ink },
  input: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, padding: 14, fontSize: 16, color: C.ink },
  btn: { flex: 1, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  sumVal: { color: C.ink, fontWeight: '600', fontSize: 15, flexShrink: 1, textAlign: 'right' },
});