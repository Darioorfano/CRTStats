export interface FirebaseEnvironment {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export const environment = {
  production: true,
  firebase: {
    apiKey: "AIzaSyCvVYUb7A2S3uRIgq7QZnqVAbuUUKdFYp4",
    authDomain: "crtstats123.firebaseapp.com",
    projectId: "crtstats123",
    storageBucket: "crtstats123.firebasestorage.app",
    messagingSenderId: "202268105854",
    appId: "1:202268105854:web:0e0f58b9ddf7cf9a754c2f",
    measurementId: "G-9VQ3SH167P",
  } satisfies FirebaseEnvironment,
};
