import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const EVENTS = "Calendar_Events";
const RESPONSES = "Event_Responses";
const COLUMNS =
  "id, created_by, team_id, title, description, location, importance, starts_at, ends_at, all_day";

// rangeStart and rangeEnd are ISO date strings: the first and last day the grid shows
export function useCalendar(rangeStart, rangeEnd) {
  const { user } = useAuth();
  const userId = user?.id;
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!userId || !rangeStart || !rangeEnd) return;

    // events that overlap the period
    const { data, error } = await supabase
      .from(EVENTS)
      .select(COLUMNS)
      .lt("starts_at", rangeEnd)
      .gte("ends_at", rangeStart)
      .order("starts_at", { ascending: true });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // and everyone's answers for them
    let responses = [];
    if (data.length > 0) {
      const res = await supabase
        .from(RESPONSES)
        .select("event_id, user_id, response")
        .in("event_id", data.map((e) => e.id));
      if (res.error) setError(res.error.message);
      else responses = res.data;
    }

    setEvents(
      data.map((e) => ({
        ...e,
        responses: responses.filter((r) => r.event_id === e.id),
      }))
    );
    setLoading(false);
  }, [userId, rangeStart, rangeEnd]);

  useEffect(() => {
    reload();
  }, [reload]);

  // when a teammate adds, changes or answers something, refresh
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`calendar-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: EVENTS }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: RESPONSES }, () => reload())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, reload]);

  // values: { title, description, location, importance, starts_at, ends_at, all_day, team_id }
  // team_id is null for a personal event
  const addEvent = async (values) => {
    setError("");
    const { error } = await supabase.from(EVENTS).insert(values);
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };

  // patch can contain only: title, description, location, importance, starts_at, ends_at, all_day
  const updateEvent = async (id, patch) => {
    setError("");
    const { data, error } = await supabase
      .from(EVENTS).update(patch).eq("id", id).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) {
      setError("Only the person who made the event, or the team owner, can change it.");
      return false;
    }
    await reload();
    return true;
  };

  const deleteEvent = async (id) => {
    setError("");
    const { data, error } = await supabase
      .from(EVENTS).delete().eq("id", id).select("id");
    if (error) { setError(error.message); return false; }
    if (data.length === 0) {
      setError("Only the person who made the event, or the team owner, can delete it.");
      return false;
    }
    await reload();
    return true;
  };

  // response: "going" | "maybe" | "declined"
  const respond = async (eventId, response) => {
    setError("");
    const { error } = await supabase
      .from(RESPONSES)
      .upsert(
        { event_id: eventId, user_id: userId, response, updated_at: new Date().toISOString() },
        { onConflict: "event_id,user_id" }
      );
    if (error) { setError(error.message); return false; }
    await reload();
    return true;
  };

  return { events, loading, error, addEvent, updateEvent, deleteEvent, respond };
}