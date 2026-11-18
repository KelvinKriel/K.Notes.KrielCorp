import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const BEAT_MS = 30000;    // report in every 30 seconds
const STALE_MS = 90000;   // no report for 90 seconds = offline

export function usePresence() {
  const { user } = useAuth();
  const [rows, setRows] = useState({});   // user id -> { status, last_seen }
  const [now, setNow] = useState(() => Date.now());
  const [myStatus, setMyStatusState] = useState("available");

  useEffect(() => {
    if (!user) return;
    let active = true;

    const beat = () => supabase.rpc("touch_presence", { p_status: null });

    // report in, then load everyone I'm allowed to see
    beat().then(async () => {
      const { data } = await supabase
        .from("Presence")
        .select("user_id, status, last_seen");
      if (!active || !data) return;
      const map = {};
      data.forEach((r) => { map[r.user_id] = r; });
      setRows(map);
      if (map[user.id]) setMyStatusState(map[user.id].status);
    });

    const beatTimer = setInterval(beat, BEAT_MS);
    const tickTimer = setInterval(() => setNow(Date.now()), BEAT_MS);

    // live changes from other people
    const channel = supabase
      .channel("presence-rows")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "Presence" },
        (payload) => {
          const row = payload.new;
          if (row?.user_id) setRows((current) => ({ ...current, [row.user_id]: row }));
        }
      )
      .subscribe();

    return () => {
      active = false;
      clearInterval(beatTimer);
      clearInterval(tickTimer);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  // "available" | "busy" | "away" | "offline"
  const availabilityOf = (userId) => {
    const row = rows[userId];
    if (!row) return "offline";
    return now - new Date(row.last_seen).getTime() > STALE_MS ? "offline" : row.status;
  };

  const setMyStatus = async (status) => {
    setMyStatusState(status);
    await supabase.rpc("touch_presence", { p_status: status });
  };

  return { availabilityOf, myStatus, setMyStatus };
}