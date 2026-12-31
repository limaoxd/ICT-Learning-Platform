// Import Firebase SDK via official CDN ES modules (no bundler needed)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD19Ee44NxNXnBHWrfqdURH6fNCcbaoPBA",
  authDomain: "ict-learning-e8461.firebaseapp.com",
  projectId: "ict-learning-e8461",
  storageBucket: "ict-learning-e8461.firebasestorage.app",
  messagingSenderId: "153454390777",
  appId: "1:153454390777:web:8aca917b8196fb82a9a128",
  measurementId: "G-KCETW20C93"
};

// Initialize Firebase & Firestore
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
