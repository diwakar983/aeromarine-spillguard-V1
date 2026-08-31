/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TimeZoneMode = 'IST' | 'UTC';

const TIMEZONE_STORAGE_KEY = 'spillguard_timezone_mode';

type Listener = (mode: TimeZoneMode) => void;

class TimeService {
  private currentMode: TimeZoneMode = 'IST'; // Default to IST as requested
  private listeners: Set<Listener> = new Set();

  constructor() {
    try {
      const saved = localStorage.getItem(TIMEZONE_STORAGE_KEY) as TimeZoneMode | null;
      if (saved === 'IST' || saved === 'UTC') {
        this.currentMode = saved;
      } else {
        this.currentMode = 'IST';
        localStorage.setItem(TIMEZONE_STORAGE_KEY, 'IST');
      }
    } catch {
      this.currentMode = 'IST';
    }
  }

  public getTimeZoneMode(): TimeZoneMode {
    return this.currentMode;
  }

  public setTimeZoneMode(mode: TimeZoneMode): void {
    this.currentMode = mode;
    try {
      localStorage.setItem(TIMEZONE_STORAGE_KEY, mode);
    } catch {}
    this.notify();
  }

  public toggleTimeZoneMode(): TimeZoneMode {
    const next = this.currentMode === 'IST' ? 'UTC' : 'IST';
    this.setTimeZoneMode(next);
    return next;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.currentMode);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => {
      try {
        fn(this.currentMode);
      } catch (err) {
        console.error('Error in timezone listener:', err);
      }
    });
  }

  public formatClock(date: Date, mode: TimeZoneMode = this.currentMode) {
    const timeZone = mode === 'IST' ? 'Asia/Kolkata' : 'UTC';

    const timeFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).formatToParts(date);

    const day = parts.find((p) => p.type === 'day')?.value || '01';
    const month = (parts.find((p) => p.type === 'month')?.value || 'Jan').toUpperCase();
    const year = parts.find((p) => p.type === 'year')?.value || '2026';

    return {
      time: timeFormatter.format(date),
      date: `${day}-${month}-${year}`,
      mode,
    };
  }

  public formatDateTime(
    dateInput: Date | string | number,
    mode: TimeZoneMode = this.currentMode,
    options?: { showWeekday?: boolean; showSeconds?: boolean; showZoneBadge?: boolean }
  ): string {
    const d = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);

    const timeZone = mode === 'IST' ? 'Asia/Kolkata' : 'UTC';
    const showWeekday = options?.showWeekday ?? true;
    const showSeconds = options?.showSeconds ?? false;
    const showZoneBadge = options?.showZoneBadge ?? true;

    const opt: Intl.DateTimeFormatOptions = {
      timeZone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    };

    if (showWeekday) {
      opt.weekday = 'short';
    }
    if (showSeconds) {
      opt.second = '2-digit';
    }

    const formatted = new Intl.DateTimeFormat('en-GB', opt).format(d);
    return showZoneBadge ? `${formatted} ${mode}` : formatted;
  }

  public formatTimeOnly(
    dateInput: Date | string | number,
    mode: TimeZoneMode = this.currentMode,
    includeSeconds = true
  ): string {
    const d = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);

    const timeZone = mode === 'IST' ? 'Asia/Kolkata' : 'UTC';
    const opt: Intl.DateTimeFormatOptions = {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    };
    if (includeSeconds) {
      opt.second = '2-digit';
    }

    return new Intl.DateTimeFormat('en-GB', opt).format(d);
  }
}

export const timeService = new TimeService();
