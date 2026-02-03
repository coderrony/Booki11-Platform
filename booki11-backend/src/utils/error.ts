export function toUserMessage(err: unknown, fallback = 'Something went wrong. Please try again shortly.') {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.includes('timeout') || raw.includes('ECONN')) return 'Network issue while fetching data. Please try again shortly.';
  if (raw.includes('Unauthorized') || raw.includes('401')) return 'Provider authentication failed. Please try again shortly.';
  if (raw.includes('429')) return 'Too many requests at the moment. Please try again shortly.';
  return fallback;
}
