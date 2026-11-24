// "Dan" je uvijek lokalni dan korisnika (YYYY-MM-DD), a ne UTC.
const p = (n: number) => String(n).padStart(2, '0');

export const localDay = (d: Date = new Date()) =>
  `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;

export const daysBack = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return localDay(d);
  });

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "Monday, November 24" iz 'YYYY-MM-DD'
export const longDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]}, ${MONTHS[m - 1]} ${d}`;
};

export const greeting = (h: number = new Date().getHours()) =>
  h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
