import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { initFirebaseAnalytics } from './app/core/firebase-app';

bootstrapApplication(AppComponent, appConfig)
  .then(() => initFirebaseAnalytics())
  .catch((err) => console.error(err));
