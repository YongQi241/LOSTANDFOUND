// Calendar days are wall-clock values. Server filters and incident times use Vietnam time.
export function displayDate(iso: string) {
  return iso.replace(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?$/, (_, y, m, d, time) =>
    d + '/' + m + '/' + y + (time ? ' ' + time : ''));
}

export function parseDate(text: string, withTime = false) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})(?: ([01]\d|2[0-3]):([0-5]\d))?$/.exec(displayDate(text.trim()));
  if (!match || Boolean(match[4]) !== withTime) return '';
  const [, d, m, y, hour, minute] = match;
  const date = y + '-' + m + '-' + d;
  const parsed = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return '';
  return withTime ? date + 'T' + hour + ':' + minute : date;
}

export function vietnamDate(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date).replace(' ', 'T');
}
