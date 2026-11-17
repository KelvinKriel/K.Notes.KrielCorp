import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Final_Plan";

// "brainstorm" and "notes" are titles that live in their own tables
const splitValues = (values) => {
  const { brainstorm, notes, ...planData } = values;
  return { planData, brainstorm, notes };
};

// Creates the row if it's missing, otherwise updates only the title
const saveTitle = (table, planId, title) =>
  supabase
    .from(table)
    .upsert({ plan_id: planId, title: title ?? "" }, { onConflict: "plan_id" });

export function usePlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const plansRef = useRef([]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    Promise.all([
      supabase.from(TABLE).select("id, data, created_at").order("created_at", { ascending: false }),
      supabase.from("Brainstorm").select("plan_id, title"),
      supabase.from("Notes").select("plan_id, title"),
    ]).then(([plansRes, brainRes, notesRes]) => {
      if (!active) return;
      const failure = plansRes.error || brainRes.error || notesRes.error;
      if (failure) {
        setError(failure.message);
      } else {
        const brainTitles = new Map(brainRes.data.map((b) => [b.plan_id, b.title]));
        const noteTitles = new Map(notesRes.data.map((n) => [n.plan_id, n.title]));
        plansRef.current = plansRes.data.map((r) => ({
          id: r.id,
          values: {
            ...r.data,
            brainstorm: brainTitles.get(r.id) || r.data?.brainstorm || r.data?.planName || "",
            notes: noteTitles.get(r.id) || r.data?.notes || r.data?.planName || "",
          },
        }));
        setPlans(plansRef.current);
      }
      setLoading(false);
    });

    return () => { active = false; };
  }, [user?.id]);

  // Update the screen immediately and return the new values
  const applyLocal = (id, patch) => {
    const plan = plansRef.current.find((p) => p.id === id);
    if (!plan) return null;
    const values = { ...plan.values, ...patch };
    plansRef.current = plansRef.current.map((p) => (p.id === id ? { ...p, values } : p));
    setPlans(plansRef.current);
    return values;
  };

  const addPlan = async (values) => {
    const { planData, brainstorm, notes } = splitValues(values);

    const { data, error } = await supabase
      .from(TABLE)
      .insert({ data: planData })
      .select("id, data")
      .single();
    if (error) { setError(error.message); return null; }

    // Create the linked Brainstorm and Notes rows
    const [b, n] = await Promise.all([
      saveTitle("Brainstorm", data.id, brainstorm),
      saveTitle("Notes", data.id, notes),
    ]);
    if (b.error || n.error) setError((b.error || n.error).message);

    const plan = { id: data.id, values: { ...data.data, brainstorm, notes } };
    plansRef.current = [plan, ...plansRef.current];
    setPlans(plansRef.current);
    return plan;
  };

  const updatePlan = async (id, patch) => {
    const values = applyLocal(id, patch);
    if (!values) return;
    const { planData, brainstorm, notes } = splitValues(values);

    const jobs = [
      supabase.from(TABLE).update({ data: planData }).eq("id", id).select("id"),
    ];
    if ("brainstorm" in patch) jobs.push(saveTitle("Brainstorm", id, brainstorm));
    if ("notes" in patch) jobs.push(saveTitle("Notes", id, notes));

    const [planRes, ...titleRes] = await Promise.all(jobs);
    if (planRes.error) setError(planRes.error.message);
    else if (planRes.data.length === 0) setError("Could not save: The database blocked this change.");
    else {
      const titleError = titleRes.find((r) => r.error);
      if (titleError) setError(titleError.error.message);
    }
  };

  // Brainstorm and Notes rows are removed automatically (on delete cascade)
  const deletePlan = async (id) => {
    const { data, error } = await supabase
      .from(TABLE)
      .delete()
      .eq("id", id)
      .select("id");
    if (error) { setError(error.message); return; }
    if (data.length === 0) {
      setError("Could not delete: The database blocked this change.");
      return;
    }
    plansRef.current = plansRef.current.filter((p) => p.id !== id);
    setPlans(plansRef.current);
  };

  return { plans, loading, error, addPlan, updatePlan, deletePlan };
}