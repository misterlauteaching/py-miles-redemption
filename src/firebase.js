import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyA0iia7kAOFNtBWpa-5Hnjpd2A3Odb_Uak",
  authDomain: "py-miles-redemption.firebaseapp.com",
  databaseURL: "https://py-miles-redemption-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "py-miles-redemption",
  storageBucket: "py-miles-redemption.firebasestorage.app",
  messagingSenderId: "691533066686",
  appId: "1:691533066686:web:476e7573a95913729a89ef",
  measurementId: "G-0JJJ9VVCVN"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Restrict Google Sign-In UI to school accounts
googleProvider.setCustomParameters({ hd: "puiying.edu.hk" });

export const db = getDatabase(app);
export const storage = getStorage(app);

// Whitelisted Teacher Admins
export const ADMIN_EMAILS = [
  "lht2.g@puiying.edu.hk",
  "tst.g@puiying.edu.hk"
];