import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";
import "../Brainstorms/brainstorm.css";

// The details shown for each plan on this page
const LIST_FIELDS = [
  { id: "planName", label: "Plan Name" },
  { id: "team", label: "Team" },
  { id: "title", label: "Notes Title" },
];

export default function NotesList() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;

    Promise.all([
      supabase.from("Final_Plan").select("id, data, created_at").order("created_at", { ascending: false }),
      supabase.from("Notes").select("plan_id, title"),
    ]).then(([plansRes, notesRes]) => {
      if (!active) return;
      const failure = plansRes.error || notesRes.error;
      if (failure) {
        setError(failure.message);
      } else {
        const titles = new Map(notesRes.data.map((n) => [n.plan_id, n.title]));
        setItems(
          plansRes.data.map((p) => ({
            id: p.id,
            planName: p.data?.planName,
            team: p.data?.team,
            title: titles.get(p.id),
          }))
        );
      }
      setLoading(false);
    });

    return () => { active = false; };
  }, [user?.id]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleItems = items.filter((item) =>
    LIST_FIELDS.some(({ id }) =>
      String(item[id] || "").toLowerCase().includes(normalizedSearch)
    )
  );

  return (
    <section className="brainstorm-list-page">
      <label className="brainstorm-search-label">
        <span>Search notes</span>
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
        {visibleItems.map((item) => (
          <Link key={item.id} className="brainstorm-card" to={`/notes/${item.id}`}>
            <dl>
              {LIST_FIELDS.map(({ id, label }) => (
                <div className="brainstorm-card-field" key={id}>
                  <dt>{label}</dt>
                  <dd>{item[id] || "Not provided"}</dd>
                </div>
              ))}
            </dl>
          </Link>
        ))}

        {!loading && visibleItems.length === 0 && (
          <p>
            {items.length === 0
              ? <>No plans yet. <Link to="/plans">Create a plan</Link> first.</>
              : "No plans match your search."}
          </p>
        )}
      </div>
    </section>
  );
}