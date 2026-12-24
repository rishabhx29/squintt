const VID_KEY = 'squint_vid_v1';

function getVisitorId(): string {
  try {
    let vid = localStorage.getItem(VID_KEY);
    if (!vid) {
      vid =
        (typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID().slice(0, 16)
          : Math.random().toString(36).slice(2, 14) + Date.now().toString(36).slice(-4));
      localStorage.setItem(VID_KEY, vid);
    }
    return vid;
  } catch {
    return 'anon';
  }
}

export type AnalyticsEventType =
  | 'visit'
  | 'round'
  | 'daily_complete'
  | 'endless_end'
  | 'share';

export function trackEvent(payload: {
  type: AnalyticsEventType;
  mode?: 'daily' | 'endless' | 'arcade';
  gameId?: string;
  accuracy?: number;
  streak?: number;
}): void {
  if (typeof window === 'undefined') return;
  // Skip tracking during local dev server unless explicitly needed
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return;
  }

  const body = JSON.stringify({
    ...payload,
    visitorId: getVisitorId(),
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/event', blob);
      return;
    }
    void fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    // Analytics must never interrupt gameplay
  }
}
