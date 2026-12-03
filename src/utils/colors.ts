import type { CriterionMode } from '../types/biogreen';

export type ScoreBand = 'green' | 'yellow' | 'red';

/** Traffic-light bands (manuscript Section 3.4.3.1): 7.5–10.0 · 4.0–7.4 · 0.5–3.9. */
export function scoreBand(score: number): ScoreBand {
  if (score >= 7.5) return 'green';
  if (score >= 4.0) return 'yellow';
  return 'red';
}

/** Traffic-light colour mapping from manuscript Section 3.4.3.1 (0.5–10.0 scale). */
export function scoreToColor(
  score: number,
  mode: CriterionMode,
  options?: { unanswered?: boolean },
): string {
  if (options?.unanswered || mode === 'UNANSWERED') return '#FFFFFF';
  if (mode === 'NA') return '#E2E8F0';
  if (mode === 'ANC') return '#475569';

  const s = Math.min(10, Math.max(0.5, score));
  const band = scoreBand(s);
  if (band === 'green') {
    return lerpHex('#4ADE80', '#15803D', (s - 7.5) / 2.5);
  }
  if (band === 'yellow') {
    // 4.0 → amber, 7.4 → yellow-green
    return lerpHex('#F59E0B', '#A3E635', (s - 4.0) / 3.4);
  }
  // 0.5 → crimson, 3.9 → coral
  return lerpHex('#B91C1C', '#F87171', (s - 0.5) / 3.4);
}

/**
 * Hub / badge text color chosen from the real luminance of the fill, so labels
 * stay readable on every point of the traffic-light gradients.
 */
export function contrastTextForScore(
  score: number,
  mode: CriterionMode,
  options?: { unanswered?: boolean },
): string {
  if (options?.unanswered || mode === 'UNANSWERED' || mode === 'NA') return '#0F172A';
  if (mode === 'ANC') return '#FFFFFF';
  const { r, g, b } = parseRgb(scoreToColor(score, mode));
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum < 0.45 ? '#FFFFFF' : '#0F172A';
}

export function lerpHex(a: string, b: string, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(pa.r + (pb.r - pa.r) * k);
  const g = Math.round(pa.g + (pb.g - pa.g) * k);
  const bl = Math.round(pa.b + (pb.b - pa.b) * k);
  return `rgb(${r},${g},${bl})`;
}

function parseRgb(color: string): { r: number; g: number; b: number } {
  if (color.startsWith('#')) return hexToRgb(color);
  const m = color.match(/\d+/g) ?? ['0', '0', '0'];
  return { r: Number(m[0]), g: Number(m[1]), b: Number(m[2]) };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}
