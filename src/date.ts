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

const DANI = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];
const MJESECI = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];

// "Ponedjeljak, 24. studenoga" iz 'YYYY-MM-DD'
export const longDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return `${DANI[new Date(y, m - 1, d).getDay()]}, ${d}. ${MJESECI[m - 1]}`;
};

export const greeting = (h: number = new Date().getHours()) =>
  h < 5 ? 'Dobra noć' : h < 11 ? 'Dobro jutro' : h < 18 ? 'Dobar dan' : 'Dobra večer';
