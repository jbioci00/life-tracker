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
