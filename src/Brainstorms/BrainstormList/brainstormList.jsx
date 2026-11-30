import { useState } from "react";
import { Link } from "react-router-dom";
import { usePlans } from "../../Plans/usePlans.js";
import "./brainstormList.css";

// The details shown for each plan on this page
const LIST_FIELDS = [
  { id: "planName", label: "Plan Name" },
  { id: "team", label: "Team" },
  { id: "brainstorm", label: "Brainstorm Title" },
];

export default function BrainstormList() {
  const { plans, loading, error } = usePlans();
  const [searchTerm, setSearchTerm] = useState("");

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visiblePlans = plans.filter((plan) =>
    LIST_FIELDS.some(({ id }) =>
      String(plan.values[id] || "").toLowerCase().includes(normalizedSearch)
    )
  );

  return (
    <section className="brainstorm-list-page">
      <label className="brainstorm-search-label">
        <span>Search brainstorms</span>
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search by plan name, team or title..."
        />
      </label>

      {loading && <p>Loading plans...</p>}
      {error && <p role="alert">{error}</p>}

      <div className="brainstorm-list">
        {visiblePlans.map((plan) => (
          <Link key={plan.id} className="brainstorm-card" to={`/brainstorms/${plan.id}`}>
            <dl>
              {LIST_FIELDS.map(({ id, label }) => (
                <div className="brainstorm-card-field" key={id}>
                  <dt>{label}</dt>
                  <dd>{plan.values[id] || "Not provided"}</dd>
                </div>
              ))}
            </dl>
          </Link>
        ))}

        {!loading && visiblePlans.length === 0 && (
          <p>
            {plans.length === 0
              ? <>No plans yet. <Link to="/plans">Create a plan</Link> first.</>
              : "No plans match your search."}
          </p>
        )}
      </div>
    </section>
  );
}