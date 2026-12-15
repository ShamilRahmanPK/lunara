const IST = 'Asia/Kolkata';

export function formatDateIST(d: Date | string): string {
  return new Intl.DateTimeFormat('en-IN', { timeZone: IST, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(d));
}

export function timeAgo(d: Date | string, now = Date.now()): string {
  const mins = Math.max(0, Math.floor((now - new Date(d).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in India as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const addDays = (day: string, n: number) => new Date(new Date(`${day}T12:00:00+05:30`).getTime() + n * 864e5);

/**
 * Report range from two India-local dates (inclusive). Defaults to the last `days` days.
 * Returns UTC instants plus the day list, so "today" means today in India, not in UTC.
 */
export function istRange(from?: string, to?: string, days = 30) {
  const toDay = to && ISO_DAY.test(to) ? to : todayIST();
  const fromDay = from && ISO_DAY.test(from) ? from : todayIST(addDays(toDay, -(days - 1)));
  const list: string[] = [];
  for (let d = fromDay; d <= toDay && list.length < 400; d = todayIST(addDays(d, 1))) list.push(d);
  return { from: new Date(`${fromDay}T00:00:00+05:30`), to: new Date(`${toDay}T23:59:59.999+05:30`), fromDay, toDay, days: list };
}
