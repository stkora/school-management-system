import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY || 'AIzaSyCC4a2swVWHHqxbKp__ZNxZ5PY8kO5BCxY',
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || 'school-management-system-9a775.firebaseapp.com',
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || 'school-management-system-9a775',
    databaseURL: process.env.REACT_APP_FIREBASE_DATABASE_URL || 'https://school-management-system-9a775-default-rtdb.firebaseio.com',
    storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || 'school-management-system-9a775.firebasestorage.app',
    messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || '564632365036',
    appId: process.env.REACT_APP_FIREBASE_APP_ID || '1:564632365036:web:a551b0eeae29daa73482c9',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const realtimeDb = getDatabase(app);
