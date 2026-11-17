import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Notes";

export function useNotes(planId) {
  const { user } = useAuth();
  const [notes, setNotes] = useState(null);   // { title, body }, or null if nothing saved yet
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const timer = useRef(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from(TABLE)
      .select("title, body")
      .eq("plan_id", planId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setNotes(data ? { title: data.title ?? "", body: data.body ?? "" } : null);
        setLoading(false);
      });
    return () => { active = false; };
  }, [planId, user?.id]);

  const save = async (title, body) => {
    const { error } = await supabase
      .from(TABLE)
      .upsert({ plan_id: planId, title, body }, { onConflict: "plan_id" });
    if (error) setError(error.message);
  };

  // Wait 600ms after the last keystroke, then save once
  const saveNotes = (title, body) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(title, body), 600);
  };

  return { notes, loading, error, saveNotes };
}