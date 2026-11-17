import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Settings";

export const DEFAULT_SETTINGS = {
  theme: "dark",
  sidebarOpen: true,
  defaultPage: "plans",
  timeFormat: "24h",
};

export function useSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const timer = useRef(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from(TABLE)
      .select("data")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setError(error.message);
        } else {
          settingsRef.current = { ...DEFAULT_SETTINGS, ...(data?.data ?? {}) };
          setSettings(settingsRef.current);
        }
        setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  const save = async (next) => {
    const { error } = await supabase
      .from(TABLE)
      .upsert(
        { user_id: user.id, data: next, updated_at: new Date().toISOString() },
        { onConflict: "user_id" }
      );
    if (error) setError(error.message);
  };

  // Update the screen now, save after 600ms of quiet
  const updateSetting = (key, value) => {
    const next = { ...settingsRef.current, [key]: value };
    settingsRef.current = next;
    setSettings(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(next), 600);
  };

  return { settings, loading, error, updateSetting };
}