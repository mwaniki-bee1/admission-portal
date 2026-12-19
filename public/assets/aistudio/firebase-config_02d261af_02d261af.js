// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your web app's Firebase configuration from terminal
const firebaseConfig = {
  apiKey: "AIzaSyDmxcZ6GTYVVj5He3gHOHSA8uAM36oDLF8",
  authDomain: "kvtc-student-portal.firebaseapp.com",
  projectId: "kvtc-student-portal",
  storageBucket: "kvtc-student-portal.firebasestorage.app",
  messagingSenderId: "916452644142",
  appId: "1:916452644142:web:988d5c02c8ff3ca18316bf"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Auth and Firestore so other files can use them
export const auth = getAuth(app);
export const db = getFirestore(app);