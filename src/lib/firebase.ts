import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  projectId: "go-automarket-pro",
  appId: "1:834725701720:web:32fa59ae76bc5cc81cc22d",
  storageBucket: "go-automarket-pro.firebasestorage.app",
  apiKey: "AIzaSyBJmjASAKGnCAHExkOPF9itvkEwR-LPCVw",
  authDomain: "go-automarket-pro.firebaseapp.com",
  messagingSenderId: "834725701720",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
