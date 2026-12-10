import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { ref, onValue } from "firebase/database";
import { auth, googleProvider, db, ADMIN_EMAILS } from "../firebase";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [studentInfo, setStudentInfo] = useState({ studentId: "", chName: "", silverRemain: 0 });
  const [pendingPoints, setPendingPoints] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setAuthError("");
      if (currentUser) {
        const email = currentUser.email.toLowerCase();
        if (!email.endsWith("@puiying.edu.hk")) {
          await signOut(auth);
          setAuthError("Please sign in with your @puiying.edu.hk school account.");
          setUser(null);
          setLoading(false);
          return;
        }

        const studentId = email.split("@")[0].replace(/\.g$/, "");
        const adminStatus = ADMIN_EMAILS.includes(email);
        setUser(currentUser);
        setIsAdmin(adminStatus);

        // Fetch Silver Miles from our read-only Vercel API bridge
        try {
          const res = await fetch(`/api/pymiles?studentId=${encodeURIComponent(studentId)}`);
          if (res.ok) {
            const data = await res.json();
            setStudentInfo({
              studentId: data.studentId || studentId,
              chName: data.chName || currentUser.displayName,
              silverRemain: data.silverRemain ?? 0,
            });
          } else {
            // Fallback if testing locally without Vercel
            setStudentInfo({
              studentId,
              chName: currentUser.displayName || studentId,
              silverRemain: 0,
            });
          }
        } catch {
          setStudentInfo({
            studentId,
            chName: currentUser.displayName || studentId,
            silverRemain: 0,
          });
        }

        // Listen to student's pending orders in Firebase to calculate remaining available points
        const ordersRef = ref(db, "orders");
        onValue(ordersRef, (snapshot) => {
          const data = snapshot.val() || {};
          let pendingTotal = 0;
          Object.values(data).forEach((order) => {
            if (order.studentId === studentId && order.status === "pending") {
              pendingTotal += order.totalPoints || 0;
            }
          });
          setPendingPoints(pendingTotal);
        });
      } else {
        setUser(null);
        setIsAdmin(false);
        setStudentInfo({ studentId: "", chName: "", silverRemain: 0 });
        setPendingPoints(0);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = () => signInWithPopup(auth, googleProvider);
  const logout = () => signOut(auth);

  // Available points = School Silver Miles minus any unfulfilled pending orders
  const availablePoints = Math.max(0, studentInfo.silverRemain - pendingPoints);

  return (
    <AuthContext.Provider
      value={{
        user,
        studentInfo,
        pendingPoints,
        availablePoints,
        isAdmin,
        loading,
        authError,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
