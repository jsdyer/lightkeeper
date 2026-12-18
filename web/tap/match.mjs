import {segments} from '../model.mjs';

export const limit = 16;
export const margins = [0, 0.1, 0.2, 0.4];

const rotate = (bars, offset) => [...bars.slice(offset), ...bars.slice(0, offset)];
const validSeconds = value => Number.isFinite(value) && value >= 0.001 && value <= 60;

export function parseTiming(text) {
  if (!text.trim() || text.length > 256) return null;
  const tokens = text.trim().split(/\s*,\s*|\s+/);
  if (tokens.length > limit || tokens.some(t => !/^\d*\.?\d+$/.test(t))) return null;
  const bars = tokens.map(Number);
  return bars.every(validSeconds) ? bars : null;
}

// Reject illustrated cycles and partial or inconsistent source sequences.
// Rotations of the same timing share a card, regardless of name or colour.
export function rhythmIndex(lights) {
  const index = new Map();
  for (const light of lights) {
    const {exact, bars} = segments(light);
    if (!exact || !Array.isArray(bars) || !bars.length || bars.length % 2 ||
        !bars.every(validSeconds) || !Number.isFinite(light.period) ||
        Math.abs(bars.reduce((a,b) => a+b, 0) - light.period) > 0.0001) continue;
    const offsets = Array.from({length:bars.length/2}, (_,i) => 2*i);
    const key = offsets.map(offset => rotate(bars,offset).join(',')).sort()[0];
    if (!index.has(key)) index.set(key, {bars, offsets, lights:[]});
    index.get(key).lights.push(light);
  }
  return [...index.values()];
}

export function matchingRhythms(index, taps, margin) {
  if (!Array.isArray(taps) || taps.length < 2 || taps.length > limit ||
      !taps.every(validSeconds) || !margins.includes(margin)) return [];
  const matches = [];
  for (const {bars, offsets, lights} of index) {
    const alignments = [];
    for (const offset of offsets) {
      const expected = i => bars[(i+offset) % bars.length];
      const error = Math.max(...taps.map((tap, i) => Math.abs(tap - expected(i))));
      // Compare every interval, including across a cycle boundary.
      if (error <= margin + 1e-9) alignments.push({
        error, offset, next:expected(taps.length)
      });
    }
    if (alignments.length === 0) continue;
    alignments.sort((a,b) => a.error-b.error);
    const {error, offset} = alignments[0];
    matches.push({bars:rotate(bars,offset), lights, error,
      starts:alignments.map(a => (a.offset-offset+bars.length) % bars.length),
      next:[...new Set(alignments.map(a => a.next))].sort((a,b) => a-b)});
  }
  return matches.sort((a,b) => a.error-b.error || a.lights[0].period-b.lights[0].period);
}

// Look ahead from every surviving phase, including two starts in a group that
// agree for several flashes. Omit hints that would run past the entry limit.
export function nextDifference(matches, recorded) {
  if (matches.length < 2) return null;
  for (let index=recorded; index<limit; index++) {
    const values = new Set(matches.flatMap(({bars,starts}) =>
      starts.map(start=>bars[(start+index)%bars.length])));
    if (values.size > 1) return {index, values:[...values].sort((a,b) => a-b)};
  }
  return null;
}
