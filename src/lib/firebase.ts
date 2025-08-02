import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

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

export { app, auth };
