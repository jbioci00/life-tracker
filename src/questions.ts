import type { Answer } from './types';

export type QType = 'scale' | 'yesno' | 'count' | 'hours' | 'time' | 'text';

export type Question = {
  id: string;
  section: string;
  label: string; // kratki naziv za pregled i povijest
  text: string; // pitanje
  type: QType;
  hint?: string;
  max?: number;
  defaultTime?: string;
};

// Pitanja su podaci: redoslijed i sadržaj mijenjaš ovdje, bez diranja ekrana.
export const QUESTIONS: Question[] = [
  { id: 'sleep_asleep', section: 'Spavanje', label: 'Zaspao', text: 'U koliko si sati zaspao?', type: 'time', defaultTime: '23:30' },
  { id: 'sleep_wake', section: 'Spavanje', label: 'Ustao', text: 'U koliko si se sati ustao?', type: 'time', defaultTime: '07:00' },
  { id: 'rested', section: 'Spavanje', label: 'Odmor', text: 'Koliko si se odmorno ustao?', type: 'scale', hint: '1 iscrpljeno, 10 potpuno odmorno' },

  { id: 'gym', section: 'Tijelo', label: 'Teretana', text: 'Jesi li bio u teretani?', type: 'yesno' },
  { id: 'walk', section: 'Tijelo', label: 'Šetnja', text: 'Koliko si danas šetao?', type: 'scale', hint: '1 gotovo nimalo, 10 jako puno' },
  { id: 'run', section: 'Tijelo', label: 'Trčanje', text: 'Jesi li trčao?', type: 'yesno' },
  { id: 'water', section: 'Tijelo', label: 'Voda', text: 'Koliko si vode pio?', type: 'scale', hint: '1 jako malo, 10 više nego dovoljno' },
  { id: 'food', section: 'Tijelo', label: 'Prehrana', text: 'Kakva je bila prehrana?', type: 'scale', hint: '1 jako loša, 10 odlična' },
  { id: 'fatigue', section: 'Tijelo', label: 'Umor', text: 'Koliko si umoran?', type: 'scale', hint: '1 nimalo, 10 potpuno iscrpljen' },

  { id: 'mood', section: 'Psiha', label: 'Raspoloženje', text: 'Kako se osjećaš?', type: 'scale', hint: '1 jako loše, 10 odlično' },
  { id: 'stress', section: 'Psiha', label: 'Stres', text: 'Koliko si pod stresom?', type: 'scale', hint: '1 nimalo, 10 ekstremno' },
  { id: 'focus', section: 'Psiha', label: 'Fokus i motivacija', text: 'Koliko si fokusiran i motiviran?', type: 'scale', hint: '1 nimalo, 10 jako' },
  { id: 'social', section: 'Psiha', label: 'Društveno', text: 'Koliko si bio među ljudima?', type: 'scale', hint: '1 nikako, 10 puno' },

  { id: 'alcohol', section: 'Navike', label: 'Alkohol', text: 'Koliko pića alkohola?', type: 'count' },
  { id: 'nicotine', section: 'Navike', label: 'Nikotin', text: 'Kako si prošao s nikotinom?', type: 'scale', hint: '1 jako loše, puno više nego što želim, 10 odlično, točno kako sam htio' },
  { id: 'phone', section: 'Navike', label: 'Mobitel', text: 'Kako si prošao s mobitelom?', type: 'scale', hint: '1 jako loše, previše vremena na ekranu, 10 odlično' },
  { id: 'work', section: 'Navike', label: 'Rad', text: 'Kako ti je prošao rad?', type: 'scale', hint: '1 jako loše, 10 odlično' },
  { id: 'study', section: 'Navike', label: 'Učenje', text: 'Kako ti je prošlo učenje?', type: 'scale', hint: '1 jako loše, 10 odlično' },

  { id: 'note', section: 'Poruka', label: 'Poruka', text: 'Tvoja poruka za danas', type: 'text', hint: 'Neobavezno' },
];

// Sati sna iz vremena zaspao i ustao (radi i kad se spava preko ponoći)
export function sleepHours(asleep?: Answer, wake?: Answer): number | null {
  if (typeof asleep !== 'string' || typeof wake !== 'string') return null;
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const diff = (toMin(wake) - toMin(asleep) + 1440) % 1440;
  return Math.round((diff / 60) * 10) / 10;
}

export function fmtAnswer(q: Question, v: Answer | undefined): string {
  if (v === null || v === undefined || v === '') return '–';
  if (q.type === 'yesno') return v ? 'Da' : 'Ne';
  if (q.type === 'hours') return `${v} h`;
  if (q.type === 'scale') return `${v}/10`;
  return String(v);
}
