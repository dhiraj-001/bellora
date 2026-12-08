import { TimeFormat } from '../types/reminder';

export function parseTimeString(time: string): { hour: number; minute: number } {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  return {
    hour: Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 9,
    minute: Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0,
  };
}

export function toTimeString(hour: number, minute: number): string {
  const h = String(Math.min(23, Math.max(0, hour))).padStart(2, '0');
  const m = String(Math.min(59, Math.max(0, minute))).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatTime(time: string, format: TimeFormat): string {
  const { hour, minute } = parseTimeString(time);
  const minStr = String(minute).padStart(2, '0');
  if (format === '24h') {
    return `${String(hour).padStart(2, '0')}:${minStr}`;
  }
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minStr} ${period}`;
}

export function combineDateAndTime(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const { hour, minute } = parseTimeString(time);
  return new Date(y, (m || 1) - 1, d || 1, hour, minute, 0, 0);
}

/**
 * Returns a sensible next available time slot (next half-hour or +15 mins, rounded to 5 mins).
 */
export function getNextSensibleTime(now: Date = new Date()): string {
  const next = new Date(now.getTime() + 30 * 60 * 1000);
  const mins = Math.ceil(next.getMinutes() / 15) * 15;
  if (mins >= 60) {
    next.setHours(next.getHours() + 1);
    next.setMinutes(0);
  } else {
    next.setMinutes(mins);
  }
  return toTimeString(next.getHours(), next.getMinutes());
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

export function sortTimesAscending(times: string[]): string[] {
  return [...times].sort((a, b) => {
    const pa = parseTimeString(a);
    const pb = parseTimeString(b);
    return pa.hour * 60 + pa.minute - (pb.hour * 60 + pb.minute);
  });
}

