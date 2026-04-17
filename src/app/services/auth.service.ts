import { Injectable, signal } from '@angular/core';
import {
  User,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { getFirebaseApp } from '../core/firebase-app';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = getAuth(getFirebaseApp());
  private readonly googleProvider = new GoogleAuthProvider();
  private readonly _user = signal<User | null>(null);
  private initResolved = false;
  private readonly initPromise: Promise<void>;

  readonly user = this._user.asReadonly();

  constructor() {
    this.initPromise = new Promise((resolve) => {
      onAuthStateChanged(this.auth, (u) => {
        this._user.set(u);
        if (!this.initResolved) {
          this.initResolved = true;
          resolve();
        }
      });
    });
  }

  /** Primera emisión de `onAuthStateChanged` (sesión restaurada o no). */
  waitUntilReady(): Promise<void> {
    return this.initPromise;
  }

  async signIn(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth, email.trim(), password);
  }

  async signInWithGoogle(): Promise<void> {
    this.googleProvider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(this.auth, this.googleProvider);
  }

  async register(email: string, password: string): Promise<void> {
    await createUserWithEmailAndPassword(this.auth, email.trim(), password);
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
  }
}
