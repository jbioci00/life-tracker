import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { QUESTIONS } from './questions';
import Summary from './Summary';
import { success, tap } from './haptics';
import type { Answer } from './types';
import { C, Card, Scale, Stepper, s, sectionColor } from './ui';

type Answers = Record<string, Answer>;
const pad = (n: number) => String(n).padStart(2, '0');
const sections = Array.from(new Set(QUESTIONS.map((q) => q.section)));

// Traka napretka podijeljena po sekcijama, svaka u svojoj boji
function Progress({ i }: { i: number }) {
  let start = 0;
  return (
    <View style={f.segs}>
      {sections.map((name) => {
        const count = QUESTIONS.filter((q) => q.section === name).length;
        const from = start;
        start += count;
        const fill = Math.max(0, Math.min(1, (i - from) / count));
        return (
          <View key={name} style={[f.seg, { flex: count }]}>
            <View style={{ height: 6, width: `${fill * 100}%`, backgroundColor: sectionColor(name) }} />
          </View>
        );
      })}
    </View>
  );
}

export default function Checkin({ initial, onSave, onCancel }: {
  initial: Answers; onSave: (a: Answers) => void; onCancel: () => void;
}) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const [i, setI] = useState(0);
  const total = QUESTIONS.length;
  const anim = useRef(new Animated.Value(0)).current;
  const lock = useRef(false);

  // Svako novo pitanje uplovi (fade + pomak)
  useEffect(() => {
    lock.current = false;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 240, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [i]);

  const set = (id: string, v: Answer) => setAnswers((a) => ({ ...a, [id]: v }));

  if (i >= total) {
    return (
      <Card title="Pregled unosa">
        <Summary answers={answers} />
        <View style={[s.row, { marginTop: 20 }]}>
          <Pressable style={[s.btn, f.ghost]} onPress={() => setI(total - 1)}><Text style={f.ghostTxt}>Natrag</Text></Pressable>
          <Pressable style={[s.btn, { backgroundColor: C.accent }]} onPress={() => { success(); onSave(answers); }}>
            <Text style={s.btnTxt}>Spremi unos</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  const q = QUESTIONS[i];
  const color = sectionColor(q.section);
  const v = answers[q.id];
  const answered = v !== undefined && v !== null && v !== '';
  const back = () => (i === 0 ? onCancel() : setI((n) => n - 1));

  // Odabir kratko pričeka da se vidi označena vrijednost, pa prijeđe dalje
  const pick = (val: Answer) => {
    if (lock.current) return;
    lock.current = true;
    set(q.id, val);
    setTimeout(() => setI((n) => n + 1), 220);
  };

  // Dalje na brojačima sprema prikazanu vrijednost (npr. 0 pića je važan podatak)
  const advance = () => {
    tap();
    if (!answered && (q.type === 'count' || q.type === 'hours')) set(q.id, 0);
    if (!answered && q.type === 'time') set(q.id, q.defaultTime ?? '12:00');
    setI((n) => n + 1);
  };
  const nextLabel = !answered && (q.type === 'scale' || q.type === 'yesno' || q.type === 'text') ? 'Preskoči' : 'Dalje';
  const [hh, mm] = (typeof v === 'string' ? v : q.defaultTime ?? '12:00').split(':').map(Number);

  return (
    <View style={[s.card, f.card]}>
      <Progress i={i} />
      <Animated.View style={{ flex: 1, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
        <View style={f.head}>
          <Text style={[f.section, { color }]}>{q.section}</Text>
          <Text style={s.mute}>{i + 1}/{total}</Text>
        </View>
        <Text style={f.question}>{q.text}</Text>
        {q.hint ? <Text style={s.mute}>{q.hint}</Text> : null}

        <View style={{ marginTop: 24 }}>
          {q.type === 'scale' && (
            <Scale color={color} value={typeof v === 'number' ? v : null} onChange={(n) => (n === null ? set(q.id, null) : pick(n))} />
          )}
          {q.type === 'yesno' && (
            <View style={s.row}>
              {[true, false].map((b) => (
                <Pressable
                  key={String(b)}
                  onPress={() => { tap(); pick(b); }}
                  style={({ pressed }) => [s.btn, f.yn, v === b && { backgroundColor: color, borderColor: color }, pressed && { transform: [{ scale: 0.96 }] }]}>
                  <Text style={[f.ynTxt, v === b && { color: '#fff' }]}>{b ? 'Da' : 'Ne'}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {(q.type === 'count' || q.type === 'hours') && (
            <Stepper value={typeof v === 'number' ? v : 0} step={q.type === 'hours' ? 0.5 : 1} max={q.max ?? 99} onChange={(n) => set(q.id, n)} />
          )}
          {q.type === 'time' && (
            <View style={s.row}>
              <Stepper value={hh} max={23} format={pad} onChange={(n) => set(q.id, `${pad(n)}:${pad(mm)}`)} />
              <Text style={s.stepVal}>:</Text>
              <Stepper value={mm} step={5} max={55} format={pad} onChange={(n) => set(q.id, `${pad(hh)}:${pad(n)}`)} />
            </View>
          )}
          {q.type === 'text' && (
            <TextInput
              multiline
              value={typeof v === 'string' ? v : ''}
              onChangeText={(t) => set(q.id, t)}
              placeholder="Piši što želiš"
              placeholderTextColor={C.mute}
              style={[s.input, { minHeight: 120, textAlignVertical: 'top' }]}
            />
          )}
        </View>
      </Animated.View>

      <View style={[s.row, { marginTop: 24 }]}>
        <Pressable style={[s.btn, f.ghost]} onPress={back}><Text style={f.ghostTxt}>Natrag</Text></Pressable>
        <Pressable style={[s.btn, { backgroundColor: color }]} onPress={advance}><Text style={s.btnTxt}>{nextLabel}</Text></Pressable>
      </View>
    </View>
  );
}

const f = StyleSheet.create({
  card: { minHeight: 500, padding: 22 },
  segs: { flexDirection: 'row', gap: 4, marginBottom: 24 },
  seg: { height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  section: { fontSize: 15, fontWeight: '700' },
  question: { fontSize: 30, fontWeight: '800', color: C.ink, letterSpacing: -0.5, lineHeight: 36, marginBottom: 8 },
  yn: { paddingVertical: 28, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
  ynTxt: { fontSize: 22, fontWeight: '700', color: C.ink },
  ghost: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
  ghostTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
});
