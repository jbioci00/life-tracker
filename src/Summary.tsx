import { Text, View } from 'react-native';
import { QUESTIONS, fmtAnswer, sleepHours } from './questions';
import type { Answer } from './types';
import { Row, sectionColor } from './ui';

const sections = Array.from(new Set(QUESTIONS.map((q) => q.section)));

// Svi odgovori grupirani po sekcijama (koristi se u pregledu unosa i u povijesti)
export default function Summary({ answers }: { answers: Record<string, Answer> }) {
  const hours = sleepHours(answers.sleep_asleep, answers.sleep_wake);
  return (
    <View>
      {sections.map((sec) => (
        <View key={sec} style={{ marginTop: 14 }}>
          <Text style={{ color: sectionColor(sec), fontWeight: '700', fontSize: 15, marginBottom: 2 }}>{sec}</Text>
          {sec === 'Spavanje' && hours !== null && <Row label="Sati sna" value={`${hours} h`} />}
          {QUESTIONS.filter((q) => q.section === sec).map((q) => (
            <Row key={q.id} label={q.label} value={fmtAnswer(q, answers[q.id])} />
          ))}
        </View>
      ))}
    </View>
  );
}
