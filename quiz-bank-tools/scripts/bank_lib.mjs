// Shared helpers for the Team Tamasha quiz bank: normalising, ids and near-duplicate detection.
import { createHash } from 'node:crypto';

export const ROUND_TYPES = ['warmup', 'trivia', 'rapid', 'showdown'];
export const CATEGORIES = ['Pop Culture', 'Funny GK', 'Weird Facts', 'Workplace Humour', 'Quick Riddles', 'Emoji Decoder', 'Jumble Mumble', 'Odd One Out', 'Finish the Phrase'];

const STOP = new Set(('a an the of is are was were what which who whom how does do did in on at to for with but can cant cannot never its it this that these those called ' +
  'be you your has have more most many much why when where from by as so about and or not no one ever been into than then there their they them its i me my we our us ' +
  'will would could should up out if s t also only just very').split(' '));

export const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function stem(w) {
  if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}
export const keywords = (s) => new Set(norm(s).split(' ').filter((w) => w && !STOP.has(w)).map(stem));
export function jaccard(a, b) { if (!a.size && !b.size) return 1; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); }

// what the question "is": prompt + clue fields
// emojis become tokens like "e1f981" so different emoji clues never look alike
const emojiTokens = (e) => [...String(e || '')].filter((c) => c.codePointAt(0) > 0x2000 && c.codePointAt(0) !== 0xfe0f && c.codePointAt(0) !== 0x200d).map((c) => 'e' + c.codePointAt(0).toString(16)).join(' ');
const promptOf = (q) => [q.question, emojiTokens(q.emoji), q.letters ? 'letters' + [...q.letters].sort().join('') : ''].join(' ');
export function makeId(q) {
  const h = createHash('sha1').update(norm(promptOf(q)) + '|' + norm(q.correctAnswer)).digest('hex');
  return 'q_' + h.slice(0, 10);
}

// Returns a reason string when `cand` duplicates `existing`, otherwise null.
export function duplicateReason(cand, existing) {
  const pa = norm(promptOf(cand)), pb = norm(promptOf(existing));
  const ansA = norm(cand.correctAnswer), ansB = norm(existing.correctAnswer);
  if (pa === pb && ansA === ansB) return 'same question and answer';
  const kqA = keywords(promptOf(cand)), kqB = keywords(promptOf(existing));
  const qSim = jaccard(kqA, kqB);
  const full = (q) => keywords(promptOf(q) + ' ' + q.correctAnswer + ' ' + (q.options || []).join(' '));
  const fSim = jaccard(full(cand), full(existing));
  if (fSim >= 0.6 && qSim >= 0.5) return `near-identical wording and options (${Math.round(fSim * 100)}% overlap)`;
  if (ansA === ansB && qSim >= 0.35) return `same answer ("${cand.correctAnswer}") and similar wording (${Math.round(qSim * 100)}% overlap)`;
  if (qSim >= 0.8 && kqA.size >= 3) return `rephrased question (${Math.round(qSim * 100)}% keyword overlap)`;
  return null;
}

export function validate(q) {
  const errs = [];
  for (const f of ['category', 'roundType', 'question', 'correctAnswer', 'funFact']) if (!q[f] || typeof q[f] !== 'string') errs.push(`missing ${f}`);
  if (!Array.isArray(q.options) || q.options.length !== 4) errs.push('needs exactly 4 options');
  else {
    if (!q.options.includes(q.correctAnswer)) errs.push('correctAnswer is not one of the options');
    if (new Set(q.options.map(norm)).size !== 4) errs.push('options repeat');
  }
  if (q.roundType && !ROUND_TYPES.includes(q.roundType)) errs.push('unknown roundType ' + q.roundType);
  return errs;
}
