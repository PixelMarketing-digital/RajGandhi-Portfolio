import calendar from '../../data/calendar.json';

export function GET() {
  const quote = (value) => '"' + value.replaceAll('"', '""') + '"';
  const csv = [calendar.columns, ...calendar.rows].map((row) => row.map(quote).join(',')).join('\r\n');
  return new Response('\uFEFF' + csv + '\r\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
