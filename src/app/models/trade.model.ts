export const SESSION_OPTIONS = ['London', 'Asia', 'New York AM', 'New York PM'] as const;

export type SessionId = (typeof SESSION_OPTIONS)[number];

export interface Trade {
  id: string;
  fecha: string;
  session: SessionId;
  /** Ej. futuros, forex, índice, ticker concreto (ES, NQ…). */
  tipoActivo: string;
  tp: number;
  sl: number;
  be: number;
}

export type TradeOutcome = 'TP' | 'SL' | 'BE' | 'Mixto';

export function dominantOutcome(tp: number, sl: number, be: number): TradeOutcome | null {
  const max = Math.max(tp, sl, be);
  if (max === 0) {
    return null;
  }
  const hits: TradeOutcome[] = [];
  if (tp === max && tp > 0) {
    hits.push('TP');
  }
  if (sl === max && sl > 0) {
    hits.push('SL');
  }
  if (be === max && be > 0) {
    hits.push('BE');
  }
  if (hits.length > 1) {
    return 'Mixto';
  }
  return hits[0] ?? null;
}
