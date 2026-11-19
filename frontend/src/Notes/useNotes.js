import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Notes";

export function useNotes(planId) {
  const { user } = useAuth();
  const [notes, setNotes] = useState(null);   // { title, pages }, or null if nothing saved yet
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const timer = useRef(null);

  useEffect(() => {
    if (!user || !planId) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase
      .from(TABLE)
      .select("title, body, pages")
      .eq("plan_id", planId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setError(error.message);
        } else if (data) {
          setNotes({
            title: data.title ?? "",
            // use the saved pages, or turn the old single block of text into page 1
            pages: Array.isArray(data.pages) && data.pages.length > 0 ? data.pages : [data.body ?? ""],
          });
        }
        setLoading(false);
      });
    return () => { active = false; };
  }, [planId, user?.id]);

  const save = async (title, pages) => {
    const { error } = await supabase
      .from(TABLE)
      .upsert({ plan_id: planId, title, pages }, { onConflict: "plan_id" });
    if (error) setError(error.message);
  };

  // Wait 600ms after the last keystroke, then save once
  const saveNotes = (title, pages) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(title, pages), 600);
  };

  return { notes, loading, error, saveNotes };
}