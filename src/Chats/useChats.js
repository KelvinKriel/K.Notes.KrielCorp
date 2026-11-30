import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Chat_Messages";
const COLUMNS = "id, team_id, receiver_id, sender_id, sender_name, text, created_at";

export function useChat(selected) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const type = selected?.type;
  const targetId = selected?.id;

  useEffect(() => {
    setMessages([]);
    setError("");
    if (!user || !type || !targetId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);

    // 1. load the latest messages
    let query = supabase.from(TABLE).select(COLUMNS);
    if (type === "team") {
      query = query.eq("team_id", targetId);
    } else {
      query = query
        .is("team_id", null)
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${targetId}),` +
          `and(sender_id.eq.${targetId},receiver_id.eq.${user.id})`
        );
    }
    query
      .order("created_at", { ascending: true })
      .limit(200)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setError(error.message);
        } else {
          setMessages((current) => {
            const ids = new Set(data.map((m) => m.id));
            return [...data, ...current.filter((m) => !ids.has(m.id))];
          });
        }
        setLoading(false);
      });

    // 2. listen for new and deleted messages
    const channel = supabase
      .channel(`chat-${type}-${targetId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: TABLE,
          filter: type === "team" ? `team_id=eq.${targetId}` : `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          const m = payload.new;
          if (type === "direct" && m.sender_id !== targetId) return;
          setMessages((current) =>
            current.some((x) => x.id === m.id) ? current : [...current, m]
          );
        }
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
  }, [type, targetId, user?.id]);

  const sendMessage = async (text) => {
    const clean = text.trim();
    if (!clean || !type) return false;
    setError("");
    const row = type === "team"
      ? { team_id: targetId, text: clean }
      : { receiver_id: targetId, text: clean };
    const { data, error } = await supabase
      .from(TABLE)
      .insert(row)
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