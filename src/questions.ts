import type { Answer } from './types';

export type QType = 'scale' | 'yesno' | 'count' | 'hours' | 'time' | 'number' | 'text';

export type Question = {
  id: string; // ključ pod kojim se odgovor sprema (ne mijenjati)
  section: string;
  label: string; // kratki naziv za pregled i povijest
  text: string; // pitanje
  type: QType;
  hint?: string;
  max?: number;
  defaultTime?: string;
  unit?: string; // za tip 'number', npr. 'kg'
  min?: number;
  defaultNum?: number; // početna vrijednost kad nema prethodnog unosa
  invert?: boolean; // true kad je visoka vrijednost loša (stres, umor): boje se okreću
};

// Pitanja su podaci: redoslijed i sadržaj mijenjaš ovdje, bez diranja ekrana.
export const QUESTIONS: Question[] = [
  { id: 'sleep_asleep', section: 'Sleep', label: 'Fell asleep', text: 'What time did you fall asleep last night?', type: 'time', defaultTime: '23:30', hint: 'Midnight and later is fine.' },
  { id: 'sleep_wake', section: 'Sleep', label: 'Woke up', text: 'What time did you wake up?', type: 'time', defaultTime: '07:00' },
  { id: 'rested', section: 'Sleep', label: 'Rested', text: 'How rested did you feel when you woke up?', type: 'scale', hint: '1 exhausted, 10 fully rested' },

  { id: 'weight', section: 'Body', label: 'Weight', text: 'What is your weight today?', type: 'number', unit: 'kg', min: 30, max: 250, defaultNum: 75, hint: 'Optional. Morning, before eating, is the most comparable.' },
  { id: 'workout', section: 'Body', label: 'Workout', text: 'How was your workout today?', type: 'scale', hint: '1 poor, 10 great. Skip if it was a rest day.' },
  { id: 'walk', section: 'Body', label: 'Walking', text: 'How much did you walk today?', type: 'scale', hint: '1 barely at all, 10 a lot' },
  { id: 'water', section: 'Body', label: 'Water', text: 'How much water did you drink?', type: 'scale', hint: '1 very little, 10 more than enough' },
  { id: 'outside', section: 'Body', label: 'Outside', text: 'How much time did you spend outside in daylight?', type: 'scale', hint: '1 none, 10 a lot' },
  { id: 'food', section: 'Body', label: 'Food', text: 'How was your eating today?', type: 'scale', hint: '1 very poor, 10 excellent' },
  { id: 'energy', section: 'Body', label: 'Energy', text: 'How energetic were you today?', type: 'scale', hint: '1 completely drained, 10 full of energy' },

  { id: 'mood', section: 'Mind', label: 'Mood', text: 'How are you feeling?', type: 'scale', hint: '1 very bad, 10 great' },
  { id: 'calm', section: 'Mind', label: 'Calm', text: 'How calm were you today?', type: 'scale', hint: '1 extremely stressed, 10 completely calm' },
  { id: 'focus', section: 'Mind', label: 'Focus and motivation', text: 'How focused and motivated were you?', type: 'scale', hint: '1 not at all, 10 very' },
  { id: 'social', section: 'Mind', label: 'Social', text: 'How much time did you spend with people?', type: 'scale', hint: '1 none, 10 a lot' },
  { id: 'relax', section: 'Mind', label: 'Relaxation', text: 'Did you make time to relax or meditate?', type: 'scale', hint: '1 not at all, 10 plenty' },
  { id: 'grateful', section: 'Mind', label: 'Gratitude', text: 'How grateful did you feel today?', type: 'scale', hint: '1 not at all, 10 very' },

  { id: 'alcohol', section: 'Habits', label: 'Alcohol', text: 'How many alcoholic drinks did you have?', type: 'count' },
  { id: 'caffeine', section: 'Habits', label: 'Caffeine', text: 'How many coffees or energy drinks did you have?', type: 'count' },
  { id: 'nicotine', section: 'Habits', label: 'Nicotine', text: 'How in control were you with nicotine today?', type: 'scale', hint: '1 used far more than I wanted, 10 fully in control (or none at all)' },
  { id: 'phone', section: 'Habits', label: 'Phone', text: 'How did your phone use go today?', type: 'scale', hint: '1 way too much screen time, 10 great' },
  { id: 'work', section: 'Habits', label: 'Work', text: 'How did work go?', type: 'scale', hint: '1 very badly, 10 great' },
  { id: 'study', section: 'Habits', label: 'Study', text: 'How did studying go?', type: 'scale', hint: '1 very badly, 10 great' },

  { id: 'note', section: 'Message', label: 'Note', text: 'Your note for today', type: 'text', hint: 'Optional' },
];

// Sati sna iz vremena zaspao i ustao (radi i kad se zaspi nakon ponoći)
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
  if (q.type === 'yesno') return v ? 'Yes' : 'No';
  if (q.type === 'hours') return `${v} h`;
  if (q.type === 'number') return `${v}${q.unit ? ' ' + q.unit : ''}`;
  if (q.type === 'scale') return `${v}/10`;
  return String(v);
}
