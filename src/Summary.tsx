import { Text, View } from 'react-native';
import { QUESTIONS, fmtAnswer, sleepHours } from './questions';
import { answered } from './plan';
import type { Answer } from './types';
import { Row, s, sectionColor } from './ui';

const sections = Array.from(new Set(QUESTIONS.map((q) => q.section)));

// Odgovori grupirani po sekcijama; prikazuju se samo pitanja na koja je odgovoreno
export default function Summary({ answers }: { answers: Record<string, Answer> }) {
  const hours = sleepHours(answers.sleep_asleep, answers.sleep_wake);
  const shown = sections
    .map((sec) => ({ sec, qs: QUESTIONS.filter((q) => q.section === sec && answered(answers[q.id])) }))
    .filter((x) => x.qs.length > 0);
  if (!shown.length) return <Text style={s.mute}>Nothing answered yet.</Text>;
  return (
    <View>
      {shown.map(({ sec, qs }) => (
        <View key={sec} style={{ marginTop: 14 }}>
          <Text style={{ color: sectionColor(sec), fontWeight: '700', fontSize: 15, marginBottom: 2 }}>{sec}</Text>
          {sec === 'Sleep' && hours !== null && <Row label="Hours slept" value={`${hours} h`} />}
          {qs.map((q) => (
            <Row key={q.id} label={q.label} value={fmtAnswer(q, answers[q.id])} />
          ))}
        </View>
      ))}
    </View>
  );
}
