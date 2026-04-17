import { Injectable, signal } from '@angular/core';
import { type FirebaseApp } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseApp } from '../core/firebase-app';
import { SESSION_OPTIONS, type SessionId, type Trade } from '../models/trade.model';

@Injectable({ providedIn: 'root' })
export class TradeService {
  private readonly app: FirebaseApp;
  private readonly db: Firestore;
  private unsub: Unsubscribe | undefined;

  private readonly _trades = signal<Trade[]>([]);
  private readonly _error = signal<string | null>(null);
  private readonly _loading = signal(true);

  readonly trades = this._trades.asReadonly();
  readonly error = this._error.asReadonly();
  readonly loading = this._loading.asReadonly();

  constructor() {
    this.app = getFirebaseApp();
    this.db = getFirestore(this.app);
  }

  startSync(): void {
    this.stopSync();
    this._loading.set(true);
    this._error.set(null);
    const q = query(collection(this.db, 'trades'), orderBy('fecha', 'desc'));
    this.unsub = onSnapshot(
      q,
      (snap) => {
        const rows: Trade[] = [];
        snap.forEach((d) => {
          const data = d.data() as Omit<Trade, 'id'>;
          if ((SESSION_OPTIONS as readonly string[]).includes(String(data.session))) {
            const tipoRaw = data.tipoActivo;
            const tipoActivo =
              typeof tipoRaw === 'string' ? tipoRaw.trim() : String(tipoRaw ?? '').trim();
            rows.push({
              id: d.id,
              fecha: data.fecha,
              session: data.session as SessionId,
              tipoActivo,
              tp: Number(data.tp) || 0,
              sl: Number(data.sl) || 0,
              be: Number(data.be) || 0,
            });
          }
        });
        this._trades.set(rows);
        this._loading.set(false);
      },
      (err) => {
        this._error.set(err.message);
        this._loading.set(false);
      },
    );
  }

  stopSync(): void {
    this.unsub?.();
    this.unsub = undefined;
  }

  async addTrade(
    payload: Pick<Trade, 'fecha' | 'session' | 'tipoActivo' | 'tp' | 'sl' | 'be'>,
  ): Promise<void> {
    this._error.set(null);
    await addDoc(collection(this.db, 'trades'), {
      fecha: payload.fecha,
      session: payload.session,
      tipoActivo: payload.tipoActivo,
      tp: payload.tp,
      sl: payload.sl,
      be: payload.be,
    });
  }

  async removeTrade(id: string): Promise<void> {
    this._error.set(null);
    await deleteDoc(doc(this.db, 'trades', id));
  }
}
