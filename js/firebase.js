import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import * as D from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';

// Public web config. Access is controlled by database.rules.json, not by hiding this.
const app = initializeApp({
  apiKey: 'AIzaSyB0LL-TUgLCAupROq4QGoVKRnr18RD3djU',
  authDomain: 'low-hanging-fruit-eu.firebaseapp.com',
  databaseURL: 'https://low-hanging-fruit-eu-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'low-hanging-fruit-eu',
  appId: '1:76514694791:web:0384f70fc514ffe2e44a22',
});
export const db = D.getDatabase(app);
export const {
  ref, set, get, push, remove, update, onValue, onChildAdded, onChildChanged, onChildRemoved,
  onDisconnect, serverTimestamp, query, limitToLast, orderByChild,
} = D;
export async function signIn() { return (await signInAnonymously(getAuth(app))).user.uid; }
export const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }] };
