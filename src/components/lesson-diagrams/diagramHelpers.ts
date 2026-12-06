export interface NodeFocusState {
  index: number;
  label: string;
  detail: string;
}

export type NodeSelectHandler = (index: number, label: string, detail: string) => void;

export type DiagramParams = Record<string, unknown>;

export function compactDiagramLabel(text: string, maxChars = 8): string {
  const head = text.split(/[：:（(]/)[0]?.trim() || text.trim();
  const chars = [...head];
  if (chars.length <= maxChars) return head;
  return `${chars.slice(0, maxChars - 1).join('')}…`;
}

export function stripStepPrefix(text: string): string {
  return text
    .replace(/^第\s*[0-9一二三四]+\s*步(?:（[^）]*）|\([^)]*\))?[：:]?\s*/u, '')
    .trim();
}

export function numParam(params: DiagramParams, key: string, fallback: number): number {
  const raw = params[key];
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function strParam(params: DiagramParams, key: string, fallback: string): string {
  const raw = params[key];
  return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : fallback;
}

export function listParam(params: DiagramParams, key: string): string[] {
  const raw = params[key];
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function wrapSvgText(text: string, maxCharsPerLine = 6): string[] {
  const clean = text.trim();
  if (clean.length <= maxCharsPerLine) return [clean];

  // 優先在空白、標點或分隔符號附近斷行，避免拆斷數字或詞彙
  const ideal = Math.min(maxCharsPerLine, Math.ceil(clean.length / 2));
  let splitIdx = -1;
  for (let i = maxCharsPerLine; i >= Math.max(2, ideal - 2); i--) {
    const ch = clean[i - 1];
    if (/[ 、，：；·/\-→]/.test(ch)) {
      splitIdx = i;
      break;
    }
  }
  if (splitIdx === -1) {
    splitIdx = maxCharsPerLine;
  }

  const first = clean.slice(0, splitIdx).trim();
  const rest = clean.slice(splitIdx).trim();
  if (!rest) return [first];
  if (rest.length <= maxCharsPerLine + 1) return [first, rest];
  return [first, `${rest.slice(0, maxCharsPerLine)}…`];
}
