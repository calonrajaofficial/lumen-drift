// Lumen Drift — the captain's journal: every discovery the survey logs,
// newest first, capped so the panel never grows past the screen.
export function createJournal() {
  const entries = [];
  const MAX_ENTRIES = 60;

  function add(text, kind = 'info') {
    entries.unshift({ text, kind, at: new Date().toLocaleTimeString() });
    if (entries.length > MAX_ENTRIES) entries.length = MAX_ENTRIES;
    return entries[0];
  }

  function recent(count) {
    return entries.slice(0, count);
  }

  function countByKind(kind) {
    return entries.filter((entry) => entry.kind === kind).length;
  }

  return { entries, add, recent, countByKind };
}
