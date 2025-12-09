import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
    apiKey: "AIzaSyB0dzpRpJ5hyVkYExhiG5j6VjGSTbdCAus",
    authDomain: "omega-vigil-425306-b2.firebaseapp.com",
    projectId: "omega-vigil-425306-b2",
    storageBucket: "omega-vigil-425306-b2.firebasestorage.app",
    messagingSenderId: "610210992644",
    appId: "1:610210992644:web:8cc4638b3cd87fa5221b51",
    measurementId: "G-N43M4M1BXM"
};
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
export { app, analytics, auth, googleProvider };
