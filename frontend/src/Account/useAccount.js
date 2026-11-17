import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Account";
const COLUMNS = "id, name, email, company";

export function useAccount() {
  const { user } = useAuth();
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from(TABLE)
      .select(COLUMNS)
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setAccount(data);
        setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  // patch can contain only { name, company }
  const saveAccount = async (patch) => {
    setError("");
    const { data, error } = await supabase
      .from(TABLE)
      .update(patch)
      .eq("id", user.id)
      .select(COLUMNS)
      .single();
    if (error) { setError(error.message); return false; }
    setAccount(data);

    // keeps the name in the sidebar in step
    if (patch.name !== undefined) {
      await supabase.auth.updateUser({ data: { name: patch.name } });
    }
    return true;
  };

  return { account, loading, error, saveAccount };
}