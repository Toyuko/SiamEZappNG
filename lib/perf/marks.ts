/**
 * Lightweight performance marks for release/profile builds.
 * No-ops when the Performance API is unavailable (older Hermes builds).
 * Prefer Expo Observe / Flipper for deeper frame metrics on device.
 */

type PerfMarkName =
  | 'app_js_start'
  | 'bootstrap_token_ready'
  | 'bootstrap_complete'
  | 'launch_complete'
  | 'first_interactive';

const marks = new Map<string, number>();

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function perfMark(name: PerfMarkName): void {
  const t = nowMs();
  marks.set(name, t);
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.debug(`[perf] mark ${name} @ ${t.toFixed(1)}ms`);
  }
}

export function perfMeasure(label: string, start: PerfMarkName, end: PerfMarkName): number | null {
  const a = marks.get(start);
  const b = marks.get(end);
  if (a == null || b == null) {
    return null;
  }
  const duration = b - a;
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.debug(`[perf] ${label}: ${duration.toFixed(1)}ms`);
  }
  return duration;
}

export function getPerfMarks(): ReadonlyMap<string, number> {
  return marks;
}

// Mark as early as this module can load (imported from root layout).
perfMark('app_js_start');
