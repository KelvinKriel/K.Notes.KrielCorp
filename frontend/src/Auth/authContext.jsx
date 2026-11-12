import { useEffect, useState } from "react";
import { AuthContext } from "./authContextValue.js";
import { supabase } from "../supabaseClient.js";

const DEV_BYPASS = import.meta.env.VITE_DEV_BYPASS === "true";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(
    DEV_BYPASS ? { id: "dev", email: "dev@example.com", user_metadata: { name: "Dev User" } } : null
  );
  const [loading, setLoading] = useState(!DEV_BYPASS);

  useEffect(() => {
    if (DEV_BYPASS) return;

    let active = true;

    const loadSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (active) setUser(data.session?.user ?? null);
      } catch (error) {
        console.error("[auth] Failed to load the current session:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email, password, name) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });
      if (error) throw error;
      return data;
    } catch (error) {
      console.error("[auth] Sign-up failed:", error);
      throw error;
    }
  };

  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return data;
    } catch (error) {
      console.error("[auth] Sign-in failed:", error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      console.error("[auth] Sign-out failed:", error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
