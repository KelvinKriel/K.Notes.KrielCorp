import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useNotes } from "./useNotes.js";
import "./notes.css";

// Outer component: loads this plan's notes
export default function Notes() {
  const { planId } = useParams();
  const { notes, loading, error, saveNotes } = useNotes(planId);

  if (loading) return <p>Loading...</p>;

  return (
    <NotesEditor
      key={planId}
      initialTitle={notes?.title ?? ""}
      initialPages={notes?.pages ?? [""]}
      onSave={saveNotes}
      error={error}
    />
  );
}

// Inner component: the actual editor
function NotesEditor({ initialTitle, initialPages, onSave, error }) {
  const [title, setTitle] = useState(initialTitle);
  const [pages, setPages] = useState(initialPages);   // one text per page
  const [pageIndex, setPageIndex] = useState(0);       // which page is open

  // update the screen and save
  const change = (nextTitle, nextPages) => {
    setTitle(nextTitle);
    setPages(nextPages);
    onSave(nextTitle, nextPages);
  };

  const editPage = (text) =>
    change(title, pages.map((p, i) => (i === pageIndex ? text : p)));

  const addPage = () => {
    const next = [...pages, ""];
    change(title, next);
    setPageIndex(next.length - 1);   // jump to the new page
  };
  const deletePage = () => {
    if (!window.confirm(`Delete "${pages.values.initialPages}"? This can't be undone.`)) return;
    deletePage(pages.id);
  };

  return (
    <section className="notes-page">
      <Link to="/notes">← Back to Notes</Link>
      {error && <p role="alert">{error}</p>}

      <div className="notes-bar">
        <label>
          <span>Notes Title: </span>
          <input value={title} onChange={(e) => change(e.target.value, pages)} />
        </label>
        <div className="notes-pager">
          <button
            type="button"
            onClick={() => setPageIndex((i) => i - 1)}
            disabled={pageIndex === 0}
            aria-label="Previous page"
          >
            ←
          </button>
          <span>Page {pageIndex + 1} of {pages.length}</span>
          <button
            type="button"
            onClick={() => setPageIndex((i) => i + 1)}
            disabled={pageIndex === pages.length - 1}
            aria-label="Next page"
          >
            →
          </button>
          <button type="button" onClick={addPage}>+ Page</button>
        </div>
      </div>

      <textarea
        className="notes-draft"
        value={pages[pageIndex] ?? ""}
        onChange={(e) => editPage(e.target.value)}
        placeholder="Write notes here..."
      />
      <div className="save-section">
        <button type="button" onClick={() => save(onSave)}>Save</button>
      </div>
    </section>
  );
}