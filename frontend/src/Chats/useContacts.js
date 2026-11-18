import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

export function useContacts() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("Contacts")
      .select("id, contact_id, name, created_at")
      .order("name", { ascending: true });
    if (error) setError(error.message);
    else setContacts(data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    reload();
  }, [reload]);

  // When someone adds you with your invite code, they appear straight away
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`contacts-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "Contacts", filter: `owner_id=eq.${user.id}` },
        () => reload()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, reload]);

  // Add someone using the invite code from their Account page
  const addContact = async (code) => {
    setError("");
    const { error } = await supabase.rpc("add_contact", { p_code: code });
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };

  const renameContact = async (id, name) => {
    setError("");
    const { data, error } = await supabase
      .from("Contacts").update({ name }).eq("id", id).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) { setError("Could not rename that contact."); return false; }
    await reload();
    return true;
  };

  const deleteContact = async (id) => {
    setError("");
    const { data, error } = await supabase
      .from("Contacts").delete().eq("id", id).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) { setError("Could not delete that contact."); return false; }
    await reload();
    return true;
  };

  return { contacts, loading, error, addContact, renameContact, deleteContact };
}