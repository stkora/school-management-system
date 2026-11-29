const { applicationDefault, cert, getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getDatabase } = require('firebase-admin/database');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.FIREBASE_PROJECT_ID || 'school-management-system-9a775';
const databaseURL = process.env.FIREBASE_DATABASE_URL
    || 'https://school-management-system-9a775-default-rtdb.firebaseio.com';
const credential = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))
    : applicationDefault();
const app = getApps().length
    ? getApps()[0]
    : initializeApp({ credential, projectId, databaseURL });

module.exports = {
    auth: getAuth(app),
    db: getFirestore(app),
    realtimeDb: getDatabase(app),
};
