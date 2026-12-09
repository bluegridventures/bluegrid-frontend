/** Provider local time, computed in the browser from the provider's IANA zone (never from the API). */
export const providerLocalTime = (timeZone) => {
  try {
    return new Date().toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  } catch {
    return '—';
  }
};

export const quotaExhausted = (quota) => !!quota && quota.used >= quota.limit;

/** <input type="datetime-local"> value -> ISO-8601 with offset (what the API wants). Unparseable text is passed on so the server can reject it. */
export const toIso = (v) => {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toISOString();
};
