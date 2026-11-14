import { useState } from "react";
import { Link } from "react-router-dom";
import { usePlans } from "../Plans/usePlans.js";
import AddPlan from "./AddPlan/addplan.jsx";
import "./plans.css";

const PLAN_FIELDS = [
  { id: "planName", label: "Plan Name", placeholder: "Enter the name of the plan" },
  { id: "startTime", label: "Start Time", type: "datetime-local" },
  { id: "team", label: "Team", placeholder: "Add team members" },
  { id: "subject", label: "Subject", placeholder: "What is this plan about?" },
  { id: "company", label: "Company", placeholder: "Enter the company or organization" },
  { id: "objective", label: "Objective", placeholder: "What do you want to achieve?", multiline: true },
  { id: "timeLimit", label: "Time Limit", type: "datetime-local" },
  { id: "brainstorm", label: "Brainstorm", placeholder: "Defaults to brainstorm plan name", prefix: "Brainstorm Title: ", link: "brainstorm" },
  { id: "notes", label: "Notes", placeholder: "Defaults to the plan name", prefix: "Notes Title: ", link: "notes" },
  { id: "finalPlan", label: "Final Plan", placeholder: "Write the final plan here", multiline: true },
];

function formatFieldValue(field, value) {
  if (!value) return "Not provided";
  if (field.type === "date") {
    return new Date(`${value}T00:00:00`).toLocaleDateString();
  }
  if (field.type === "datetime-local") {
    return new Date(value).toLocaleString();
  }
  return value;
}

function Plans() {
  const { plans, setPlans } = usePlans();
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddPlanOpen, setIsAddPlanOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(null);
  const closeForm = () => {
    setIsAddPlanOpen(false);
    setIsEditing(null);
  };
  const handleAddPlan = (values) => {
    const planName = values.planName?.trim() || "Untitled Plan";
    const filled = {
      ...values,
      planName,
      notes: values.notes?.trim() || planName,
      brainstorm: values.brainstorm?.trim() || planName,
    };
    if (isEditing) {
      setPlans((current) =>
        current.map((p) =>
          p.id === isEditing.id ? { ...p, values: { ...p.value, ...filled} }: p)
      );
    } else { setPlans((current) => [{ id: crypto.randomUUID(), values: filled}, ...current]);
    }
    closeForm();
  };
  
  const handleEditPlan = (plan) => {
    setIsEditing(plan);
    setIsAddPlanOpen(true);
  };
  const handleDeletePlan = (plan) => {
    if (!window.confirm(`Delete "${plan.values.planName}"? This cant be undone.`)) return;
    setPlans((current) => current.filter((p) => p.id !== plan.id));
    };
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visiblePlans = plans.filter((plan) =>
    PLAN_FIELDS.some(({ id }) =>
      String(plan.values[id] || "").toLowerCase().includes(normalizedSearch)
    )
  );

  return (
    <section className="plans-container">
      <header className="plans-header">
        <div>
          <p className="plans-eyebrow">K-Notes workspace</p>
          <h1>Final Plan Sheets</h1>
          <p className="plans-description">Organize the details and shape your next plan.</p>
        </div>
        <button
          className="plans-add-button"
          type="button"
          onClick={() => setIsAddPlanOpen(true)}
        >
          Add a plan
        </button>
      </header>

      <label className="plans-search-label">
        <span>Search plans</span>
        <input
          className="plans-search"
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search by plan details..."
        />
      </label>

      <div className="plans-list">
        {visiblePlans.map((plan) => (
          <article className="plan-sheet" key={plan.id}>
            <header className="plan-sheet-header">
              <div>
                <p className="plan-sheet-kicker">K-Notes · Final Plan Sheet</p>
                <h2>{plan.values.planName || "Untitled Plan"}</h2>
              </div>
              <button type="button" className="plan-sheet-number" onClick={() => handleDeletePlan(plan)}>DELETE</button>
              <button type="button" className="plan-sheet-number" onClick={() => handleEditPlan(plan)}>EDIT</button>
            </header>
            <dl className="plan-sheet-details">
              {PLAN_FIELDS.map((field) => {
                const value = plan.values[field.id];
                return (                  
                  <div className={`plan-sheet-field${field.multiline ? " plan-sheet-field-wide" : ""}`} key={field.id}>
                    <dt>{field.label}</dt>
                    <dd>
                      {field.link ? (
                        <Link className="plan-link" to={`/${field.link}/${plan.id}`}>
                          {field.prefix}{formatFieldValue(field, value)}
                        </Link>
                      ) : (
                        formatFieldValue(field, value)
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </article>
        ))}         
                
        {visiblePlans.length === 0 && (
          <p className="plans-empty">
            {plans.length === 0
              ? "No plans yet. Select “Add a plan” to create your first one."
              : "No plans match your search."}
          </p>
        )}
      </div>

      {isAddPlanOpen && (
        <AddPlan
          fields={PLAN_FIELDS}
          initialValue={isEditing?.values}
          onAdd={handleAddPlan}
          onClose={() => setIsAddPlanOpen(false)}
        />
      )}
    </section>
  );
}

export default Plans;
