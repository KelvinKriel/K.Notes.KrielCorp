import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Chat_Messages";
const COLUMNS = "id, team_id, sender_id, sender_name, text, created_at";

export function useChat(teamId) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || !teamId) return;
    let active = true;

    // 1. load the latest messages
    supabase
      .from(TABLE)
      .select(COLUMNS)
      .eq("team_id", teamId)
      .order("created_at", { ascending: true })
      .limit(200)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setError(error.message);
        } else {
          // keep anything that arrived live while this was loading
          setMessages((current) => {
            const ids = new Set(data.map((m) => m.id));
            return [...data, ...current.filter((m) => !ids.has(m.id))];
          });
        }
        setLoading(false);
      });

    // 2. listen for new and deleted messages
    const channel = supabase
      .channel(`chat-${teamId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: TABLE, filter: `team_id=eq.${teamId}` },
        (payload) =>
          setMessages((current) =>
            current.some((m) => m.id === payload.new.id) ? current : [...current, payload.new]
          )
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: TABLE },
        (payload) => setMessages((current) => current.filter((m) => m.id !== payload.old.id))
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [teamId, user?.id]);

  const sendMessage = async (text) => {
    const clean = text.trim();
    if (!clean) return false;
    setError("");
    const { data, error } = await supabase
      .from(TABLE)
      .insert({ team_id: teamId, text: clean })
      .select(COLUMNS)
      .single();
    if (error) { setError(error.message); return false; }
    setMessages((current) =>
      current.some((m) => m.id === data.id) ? current : [...current, data]
    );
    return true;
  };

  const deleteMessage = async (id) => {
    const { data, error } = await supabase
      .from(TABLE).delete().eq("id", id).select("id");
    if (error) { setError(error.message); return; }
    if (data.length === 0) { setError("You can only delete your own messages."); return; }
    setMessages((current) => current.filter((m) => m.id !== id));
  };

  return { messages, loading, error, sendMessage, deleteMessage };
}