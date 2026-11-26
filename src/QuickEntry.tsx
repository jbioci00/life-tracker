import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { longDate } from './date';
import { success, tap } from './haptics';
import { answered } from './plan';
import { sleepHours, type Question } from './questions';
import type { Answer } from './types';
import { C, Faces, NumberStepper, StepBtn, Stepper, s, sectionColor } from './ui';

type Answers = Record<string, Answer>;
const pad = (n: number) => String(n).padStart(2, '0');
const shiftTime = (t: string, d: number) => {
  const [h, m] = t.split(':').map(Number);
  const x = (h * 60 + m + d + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
};

// Sva pitanja na jednom ekranu. Uobičajeni odgovori (iscrtkani okvir) su unaprijed odabrani:
// dodirni samo ono što je danas bilo drukčije i spremi.
export default function QuickEntry({ day, questions, initial, suggestions, onSave, onCancel, onFull }: {
  day: string;
  questions: Question[];
  initial: Answers;
  suggestions: Answers;
  onSave: (a: Answers) => void;
  onCancel: () => void;
  onFull: (draft: Answers) => void;
}) {
  const [answers, setAnswers] = useState<Answers>({ ...suggestions, ...initial });
  const [sugg, setSugg] = useState<string[]>(Object.keys(suggestions).filter((k) => !answered(initial[k])));
  const set = (id: string, v: Answer) => {
    setAnswers((a) => ({ ...a, [id]: v }));
    setSugg((x) => x.filter((k) => k !== id));
  };
  const sections = Array.from(new Set(questions.map((q) => q.section)));
  const hours = sleepHours(answers.sleep_asleep, answers.sleep_wake);

  const finish = () => {
    const out: Answers = { ...answers };
    for (const q of questions) if (q.type === 'count' && !answered(out[q.id])) out[q.id] = 0; // 0 pića je važan podatak
    success();
    onSave(out);
  };

  return (
    <View style={s.card}>
      <Text style={st.title}>{longDate(day)}</Text>
      <Text style={s.mute}>
        {sugg.length > 0
          ? 'Pre-filled with your usual answers (dashed). Tap anything that was different, then save.'
          : 'Tap an answer for each question. You can skip any of them.'}
      </Text>

      {sections.map((sec) => (
        <View key={sec} style={{ marginTop: 22 }}>
          <Text style={{ color: sectionColor(sec), fontWeight: '800', fontSize: 16 }}>{sec}</Text>
          {sec === 'Sleep' && hours !== null && <Text style={s.mute}>About {hours} h of sleep</Text>}

          {questions.filter((q) => q.section === sec).map((q) => {
            const v = answers[q.id];
            const isSug = sugg.includes(q.id);
            const has = answered(v);
            return (
              <View key={q.id} style={st.item}>
                <View style={st.head}>
                  <Text style={st.label}>{q.label}</Text>
                  {q.type === 'scale' && <Text style={[st.val, isSug && { opacity: 0.5 }]}>{typeof v === 'number' ? v : '–'}</Text>}
                </View>
                {q.type === 'scale' && q.hint ? <Text style={st.hint}>{q.hint}</Text> : null}

                {q.type === 'scale' && (
                  <Faces value={typeof v === 'number' ? v : null} suggested={isSug} onChange={(n) => set(q.id, n)} />
                )}

                {q.type === 'yesno' && (
                  <View style={s.row}>
                    {[true, false].map((b) => (
                      <Pressable
                        key={String(b)}
                        onPress={() => { tap(); set(q.id, b); }}
                        style={[s.btn, st.yn, v === b && { backgroundColor: sectionColor(sec), borderColor: sectionColor(sec) }]}>
                        <Text style={[st.ynTxt, v === b && { color: '#fff' }]}>{b ? 'Yes' : 'No'}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {q.type === 'count' && (
                  <View style={{ alignItems: 'flex-start' }}>
                    <Stepper value={typeof v === 'number' ? v : 0} max={q.max ?? 99} onChange={(n) => set(q.id, n)} />
                  </View>
                )}

                {q.type === 'time' && (
                  <View style={s.row}>
                    <StepBtn label="−" onPress={() => set(q.id, shiftTime(typeof v === 'string' ? v : q.defaultTime ?? '12:00', -15))} />
                    <Pressable onPress={() => { tap(); set(q.id, typeof v === 'string' ? v : q.defaultTime ?? '12:00'); }}>
                      <Text style={[st.time, (isSug || !has) && { opacity: 0.45 }]}>{typeof v === 'string' ? v : q.defaultTime ?? '12:00'}</Text>
                    </Pressable>
                    <StepBtn label="+" onPress={() => set(q.id, shiftTime(typeof v === 'string' ? v : q.defaultTime ?? '12:00', 15))} />
                    {!has && <Text style={s.mute}>tap the time to confirm</Text>}
                  </View>
                )}

                {q.type === 'number' && (
                  <View style={{ opacity: has && !isSug ? 1 : 0.55 }}>
                    <NumberStepper value={typeof v === 'number' ? v : q.defaultNum ?? 0} unit={q.unit} min={q.min} max={q.max} onChange={(n) => set(q.id, n)} />
                  </View>
                )}

                {q.type === 'text' && (
                  <TextInput
                    multiline
                    value={typeof v === 'string' ? v : ''}
                    onChangeText={(t) => set(q.id, t)}
                    placeholder="Write whatever you like (tap the mic on your keyboard to dictate)"
                    placeholderTextColor={C.mute}
                    style={[s.input, { minHeight: 90, textAlignVertical: 'top' }]}
                  />
                )}
              </View>
            );
          })}
        </View>
      ))}

      <View style={[s.row, { marginTop: 28 }]}>
        <Pressable style={[s.btn, st.ghost]} onPress={onCancel}><Text style={st.ghostTxt}>Cancel</Text></Pressable>
        <Pressable style={[s.btn, { backgroundColor: C.accent }]} onPress={finish}>
          <Text style={s.btnTxt}>{sugg.length > 0 ? 'Looks right, save' : 'Save'}</Text>
        </Pressable>
      </View>
      <Pressable style={{ marginTop: 14, alignItems: 'center' }} onPress={() => { tap(); onFull(answers); }}>
        <Text style={{ color: C.accent, fontWeight: '700' }}>Answer one by one instead</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: C.ink, marginBottom: 4 },
  item: { marginTop: 18 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 },
  label: { color: C.ink, fontWeight: '700', fontSize: 16 },
  val: { color: C.ink, fontWeight: '800', fontSize: 16 },
  hint: { color: C.mute, fontSize: 12, marginBottom: 8 },
  time: { minWidth: 84, textAlign: 'center', fontSize: 26, fontWeight: '800', color: C.ink },
  yn: { paddingVertical: 14, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
  ynTxt: { fontSize: 18, fontWeight: '700', color: C.ink },
  ghost: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
  ghostTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
});
