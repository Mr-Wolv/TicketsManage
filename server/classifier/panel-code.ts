/**
 * Dashboard panels can store a coded closing reason such as:
 *
 *   N.11 : Report  >  [2 Points]  >  (البلاغ عن شتيمه او هكر او غش او ثغرة)
 *
 * Only the label ("Report") is meaningful for classification; the "N.11",
 * the point bracket and the Arabic explanation are panel metadata. Without
 * this normalisation the deterministic rules see the whole code as unfamiliar
 * wording and award the General problem fallback, which under-scores very
 * common reasons.
 *
 * Compound codes keep each label, joined with " / " so the existing compound
 * splitter can score each purpose independently. The raw reason is never
 * modified; only the text handed to the classifier is.
 */
const CODE_PREFIX = /^N\.\d+\s*:/i;
const POINTS_BRACKET = /^\[\s*\d+(\.\d+)?\s*-?\s*points?\s*\]$/i;

export function stripPanelCode(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!CODE_PREFIX.test(text)) return text;

  const labels: string[] = [];
  for (const part of text.split(/\s*>\s*/)) {
    const head = part.replace(/^N\.\d+\s*:\s*/i, '').trim();
    if (!head) continue;
    if (POINTS_BRACKET.test(head)) continue;
    if (/^[([{]/.test(head)) continue;
    labels.push(head);
  }
  return labels.length ? labels.join(' / ') : text;
}
