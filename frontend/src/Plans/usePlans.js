import { useEffect, useState } from "react";

const STORAGE_KEY = "k-notes-plans";

function loadPlans() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

export function usePlans() {
  const [plans, setPlans] = useState(loadPlans);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    } catch {
      /* storage unavailable, ignore */
    }
  }, [plans]);

  const updatePlanValue = (planId, fieldId, value) =>
    setPlans((current) =>
      current.map((p) =>
        p.id === planId ? { ...p, values: { ...p.values, [fieldId]: value } } : p
      )
    );

  return { plans, setPlans, updatePlanValue };
}