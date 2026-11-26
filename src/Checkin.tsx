import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Question } from './questions';
import Summary from './Summary';
import { success, tap } from './haptics';
import type { Answer } from './types';
import { C, Card, NumberStepper, ScoreSlider, Stepper, TimeStepper, s, sectionColor } from './ui';

type Answers = Record<string, Answer>;

// Traka napretka podijeljena po sekcijama, svaka u svojoj boji
function Progress({ i, questions }: { i: number; questions: Question[] }) {
  const sections = Array.from(new Set(questions.map((q) => q.section)));
  let start = 0;
  return (
    <View style={f.segs}>
      {sections.map((name) => {
        const count = questions.filter((q) => q.section === name).length;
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

export default function Checkin({ questions, initial, defaults = {}, onSave, onCancel }: {
  questions: Question[]; initial: Answers; defaults?: Answers; onSave: (a: Answers) => void; onCancel: () => void;
}) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const [i, setI] = useState(0);
  const total = questions.length;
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
      <Card title="Review entry">
        <Summary answers={answers} />
        <View style={[s.row, { marginTop: 20 }]}>
          <Pressable style={[s.btn, f.ghost]} onPress={() => setI(total - 1)}><Text style={f.ghostTxt}>Back</Text></Pressable>
          <Pressable style={[s.btn, { backgroundColor: C.accent }]} onPress={() => { success(); onSave(answers); }}>
            <Text style={s.btnTxt}>Save entry</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  const q = questions[i];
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
  const nextLabel = !answered && (q.type === 'scale' || q.type === 'yesno' || q.type === 'text' || q.type === 'number') ? 'Skip' : 'Next';
  const timeVal = typeof v === 'string' ? v : q.defaultTime ?? '12:00';
  const hour = Number(timeVal.split(':')[0]);
  const dflt = defaults[q.id];
  const numVal = typeof v === 'number' ? v : typeof dflt === 'number' ? dflt : q.defaultNum ?? 0;

  return (
    <View style={[s.card, f.card]}>
      <Progress i={i} questions={questions} />
      <Animated.View style={{ flex: 1, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
        <View style={f.head}>
          <Text style={[f.section, { color }]}>{q.section}</Text>
          <Text style={s.mute}>{i + 1}/{total}</Text>
        </View>
        <Text style={f.question}>{q.text}</Text>
        {q.hint ? <Text style={s.mute}>{q.hint}</Text> : null}

        <View style={{ marginTop: 24 }}>
          {q.type === 'scale' && (
            <ScoreSlider invert={q.invert} value={typeof v === 'number' ? v : null} onChange={(n) => set(q.id, n)} />
          )}
          {q.type === 'yesno' && (
            <View style={s.row}>
              {[true, false].map((b) => (
                <Pressable
                  key={String(b)}
                  onPress={() => { tap(); pick(b); }}
                  style={({ pressed }) => [s.btn, f.yn, v === b && { backgroundColor: color, borderColor: color }, pressed && { transform: [{ scale: 0.96 }] }]}>
                  <Text style={[f.ynTxt, v === b && { color: '#fff' }]}>{b ? 'Yes' : 'No'}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {(q.type === 'count' || q.type === 'hours') && (
            <Stepper value={typeof v === 'number' ? v : 0} step={q.type === 'hours' ? 0.5 : 1} max={q.max ?? 99} onChange={(n) => set(q.id, n)} />
          )}
          {q.type === 'time' && (
            <TimeStepper
              value={timeVal}
              onChange={(t) => set(q.id, t)}
              note={q.id === 'sleep_asleep' && hour < 6 ? 'After midnight' : undefined}
            />
          )}
          {q.type === 'number' && (
            <View>
              <NumberStepper value={numVal} unit={q.unit} min={q.min} max={q.max} onChange={(n) => set(q.id, n)} />
              {!answered && (
                <Pressable style={[s.btn, f.ghost, { flex: 0, marginTop: 14 }]} onPress={() => { tap(); set(q.id, numVal); }}>
                  <Text style={f.ghostTxt}>Use {numVal.toFixed(1)} {q.unit ?? ''}</Text>
                </Pressable>
              )}
            </View>
          )}
          {q.type === 'text' && (
            <TextInput
              multiline
              value={typeof v === 'string' ? v : ''}
              onChangeText={(t) => set(q.id, t)}
              placeholder="Write whatever you like (tap the mic on your keyboard to dictate)"
              placeholderTextColor={C.mute}
              style={[s.input, { minHeight: 120, textAlignVertical: 'top' }]}
            />
          )}
        </View>
      </Animated.View>

      <View style={[s.row, { marginTop: 24 }]}>
        <Pressable style={[s.btn, f.ghost]} onPress={back}><Text style={f.ghostTxt}>Back</Text></Pressable>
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
