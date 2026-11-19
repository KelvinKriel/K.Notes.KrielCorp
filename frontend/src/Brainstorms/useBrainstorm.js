import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Brainstorm";

export function useBrainstorm(planId) {
  const { user } = useAuth();
  const [brainstorm, setBrainstorm] = useState(null);   // { title, nodes }, or null if nothing saved yet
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
      .select("title, data")
      .eq("plan_id", planId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setBrainstorm(data ? { title: data.title ?? "", nodes: data.data } : null);
        setLoading(false);
      });
    return () => { active = false; };
  }, [planId, user?.id]);

  // Creates the row the first time, updates it after that
  const save = async (title, nodes) => {
    const { error } = await supabase
      .from(TABLE)
      .upsert({ plan_id: planId, title, data: nodes }, { onConflict: "plan_id" });
    if (error) setError(error.message);
  };

  // Wait 600ms after the last change, then save once
  const saveBrainstorm = (title, nodes) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(title, nodes), 600);
  };

  return { brainstorm, loading, error, saveBrainstorm };
}