import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Final_Plan";

export function usePlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const plansRef = useRef([]);
  const timers = useRef({});

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from(TABLE)
      .select("id, data, created_at")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if(!active) return;
        if(error) {
          setError(error.message);
          console.log(error);
        } else {
          plansRef.current = data.map((r) => ({ id: r.id, values: r.data }));
          setPlans(plansRef.current);
        }
        setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  const applyLocal = (id, patch) => {
    const plan = plansRef.current.find((p) => (p.id === id ? { ...p, values } : p));
    if (!plan) return null;
    const values = { ...plan.values, ...patch };
    plansRef.current = plansRef.current.map((p) => (p.id === id? { ...p, values } : p));
    setPlans(plansRef.current);
    return values;
  };

  const save = async (id, values) => {
    const { error } = await supabase.from(TABLE).update({ data: values }).eq("id", id);
    if (error) setError(error.message);
  };

  const addPlan = async (values) => {
    const { data, error } = await supabase
      .from(TABLE)
      .insert({ data: values })
      .select("id, data")
      .single();
    if (error) { setError(error.message); return null; }
    const plan = { id: data.id, values: data.data };
    plansRef.current = [plan, ...plansRef.current];
    setPlans(plansRef.current);
    return plan;
  };

  const updatePlan = (id, patch) => {
    const values = applyLocal(id, patch);
    return values ? save(id, values) : null;
  };

  const updatePlanValue = (id, fieldId, value) => {
    const values = applyLocal(id, { [fieldId]: value });
    if (!values) return;
    clearTimeOut(timers.current[id]);
    timers.current[id] = setTimeout(() => save(id, values), 600);
  };

  const deletePlan = async (id) => {
    const { error } = await supabase.from(TABLE).delete().eq("id", id);
    if (error) { setError(error.message); return; }
    plansRef.current = plansRef.current.filter((p) => p.id !== id);
  };

  return { plans, loading, error, addPlan, updatePlan, updatePlanValue, deletePlan };
  

}