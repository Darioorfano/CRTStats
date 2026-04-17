import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { environment } from '../../environments/environment';

let analyticsReady = false;

/** Una sola instancia de app Firebase (evita errores por doble init). */
export function getFirebaseApp(): FirebaseApp {
  return getApps().length === 0 ? initializeApp(environment.firebase) : getApp();
}

/** Analytics solo en navegador y si hay measurementId. */
export async function initFirebaseAnalytics(): Promise<void> {
  if (analyticsReady) {
    return;
  }
  const supported = await isSupported();
  if (!supported || !environment.firebase.measurementId) {
    return;
  }
  getAnalytics(getFirebaseApp());
  analyticsReady = true;
}
