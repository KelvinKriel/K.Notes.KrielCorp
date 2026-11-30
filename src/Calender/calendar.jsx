import { useState } from "react";
import { useAuth } from "../Auth/useAuth.js";
import { useTeams } from "../Teams/useTeams.js";
import { useCalendar } from "./useCalendar.js";
import "./calendar.css";

// ---------- things that never change ----------
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const IMPORTANCE_LEVELS = [
  { id: "low", label: "Not important" },
  { id: "medium", label: "Slightly important" },
  { id: "high", label: "Very important" },
];

const ANSWERS = [
  { id: "going", label: "Going" },
  { id: "maybe", label: "Maybe" },
  { id: "declined", label: "Declined" },
];

const pad = (n) => String(n).padStart(2, "0");

// "2026-11-20", built from the LOCAL date (toISOString would shift the day)
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// "2026-11-20T09:00", the format a datetime-local box wants
const toInputValue = (iso) => {
  const d = new Date(iso);
  return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const importanceLabel = (id) => IMPORTANCE_LEVELS.find((l) => l.id === id)?.label ?? id;
const answerLabel = (id) => ANSWERS.find((a) => a.id === id)?.label ?? "No answer";

function formatWhen(event) {
  const start = new Date(event.starts_at);
  const end = new Date(event.ends_at);
  const day = start.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  if (event.all_day) return `${day} · all day`;
  const time = { hour: "2-digit", minute: "2-digit" };
  return `${day} · ${start.toLocaleTimeString([], time)} to ${end.toLocaleTimeString([], time)}`;
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */
export default function Calendar() {
  // ---------- state: changes, and the screen must redraw ----------
  const [month, setMonth] = useState(() => new Date());
  const [view, setView] = useState("mine");
  const [teamId, setTeamId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDay, setSelectedDay] = useState(null);      // "2026-11-20", the day clicked
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);    // null = adding
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // ---------- from other hooks ----------
  const { user } = useAuth();
  const userId = user?.id;
  const { teams } = useTeams();
  const activeTeamId = teams.some((t) => t.id === teamId) ? teamId : teams[0]?.id ?? null;
  const formCalendar = view === "team" && activeTeamId ? activeTeamId : "mine";

  // ---------- derived: the 42 boxes, worked out from the month ----------
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (firstOfMonth.getDay() + 6) % 7;            // the grid starts on Monday
  const days = Array.from(
    { length: 42 },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i)
  );
  const rangeStart = days[0].toISOString();
  const rangeEnd = new Date(
    days[41].getFullYear(), days[41].getMonth(), days[41].getDate() + 1
  ).toISOString();

  // ---------- from the database ----------
  const { events, loading, error, addEvent, updateEvent, deleteEvent, respond } =
    useCalendar(rangeStart, rangeEnd);

  // ---------- derived: worked out from events ----------
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleEvents = events
    .filter((e) => (view === "mine" ? !e.team_id : Boolean(e.team_id)))
    .filter((e) =>
      `${e.title} ${e.description} ${e.location}`.toLowerCase().includes(normalizedSearch)
    );

  // { "2026-11-20": [event, event], ... }
  const eventsByDay = {};
  visibleEvents.forEach((e) => {
    const key = dayKey(new Date(e.starts_at));
    (eventsByDay[key] ??= []).push(e);
  });

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;
  const selectedTeam = teams.find((t) => t.id === selectedEvent?.team_id) ?? null;
  const myAnswer = selectedEvent?.responses.find((r) => r.user_id === userId)?.response;
  const canManage =
    Boolean(selectedEvent) &&
    (selectedEvent.created_by === userId || selectedTeam?.owner_id === userId);
  const authorName =
    selectedEvent?.created_by === userId
      ? "you"
      : selectedTeam?.members.find((m) => m.user_id === selectedEvent.created_by)?.name || "a teammate";

  // ---------- handlers ----------
  const goToMonth = (step) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));

  const goToToday = () => setMonth(new Date());

  const handleCalendarChange = (value) => {
    if (value === "mine") {
      setView("mine");
    } else {
      setView("team");
      setTeamId(value);
    }
    setSelectedEventId(null);
  };

  const handleDayClick = (day) => {
    setSelectedDay(dayKey(day));
    setEditingEvent(null);
  };

  const handleEventClick = (event) => {
    setSelectedEventId(event.id);
    setConfirmDeleteId(null);
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setSelectedDay(null);
  };

  const handleSave = async (values) => {
    const ok = editingEvent
      ? await updateEvent(editingEvent.id, values)
      : await addEvent(values);
    if (ok) {
    // show the calendar the new event went to
      if (!editingEvent) handleCalendarChange(values.team_id ?? "mine");
      setEditingEvent(null);
      setSelectedDay(null);
    }
    return ok;
  };

  const clearForm = () => {
    setEditingEvent(null);
    setSelectedDay(null);
  };

  // two clicks, so it works even where window.confirm is blocked
  const handleDelete = async (event) => {
    if (confirmDeleteId !== event.id) {
      setConfirmDeleteId(event.id);
      return;
    }
    const ok = await deleteEvent(event.id);
    if (ok) {
      setSelectedEventId(null);
      setConfirmDeleteId(null);
    }
  };

  // ---------- the screen ----------
  return (
    <section className="calendar-page">
      <header className="calendar-bar">
        <button type="button" onClick={() => goToMonth(-1)} aria-label="Previous month">←</button>
        <h2 className="calendar-month">
          {month.toLocaleDateString([], { month: "long", year: "numeric" })}
        </h2>
        <button type="button" onClick={() => goToMonth(1)} aria-label="Next month">→</button>
        <button type="button" onClick={goToToday}>Today</button>
        <span className="calendar-spacer" />
        <button
          type="button"
          className={view === "mine" ? "active" : ""}
          onClick={() => handleCalendarChange("mine")}
        >
          My calendar
        </button>
        <button
          type="button"
          className={view === "team" ? "active" : ""}
          disable={!activeTeamId}
          title={activeTeamId ? "" : "Create or join a team first"}
          onClick={() => handleCalendarChange(activeTeamId)}
        >
          Team calendar
        </button>
      </header>

      <input
        type="search"
        className="calendar-search"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search events"
        aria-label="Search events"
      />

      {loading && <p className="calendar-note">Loading...</p>}
      {error && <p role="alert" className="calendar-error">{error}</p>}

      <div className="calendar-grid">
        {WEEKDAYS.map((d) => (
          <div className="calendar-weekday" key={d}>{d}</div>
        ))}

        {days.map((day) => {
          const key = dayKey(day);
          const classes = [
            "calendar-day",
            day.getMonth() !== month.getMonth() ? "outside" : "",
            key === dayKey(new Date()) ? "today" : "",
            key === selectedDay ? "selected" : "",
          ].join(" ");
          return (
            <div key={key} className={classes} onClick={() => handleDayClick(day)}>
              <span className="calendar-day-number">{day.getDate()}</span>
              {(eventsByDay[key] ?? []).map((e) => (
                <button
                  type="button"
                  key={e.id}
                  className={`calendar-event ${e.importance}${e.id === selectedEventId ? " selected" : ""}`}
                  onClick={(click) => {
                    click.stopPropagation();   // don't also pick the day
                    handleEventClick(e);
                  }}
                >
                  {e.title || "Untitled"}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <div className="calendar-legend">
        {IMPORTANCE_LEVELS.map((l) => (
          <span key={l.id}><i className={`legend-dot ${l.id}`} />{l.label}</span>
        ))}
      </div>

      <div className="calendar-panels">
        {/* left card: add or edit */}
        <div className="calendar-card">
          <h3>{editingEvent ? "Edit event" : "Add event"}</h3>
          <EventForm
            key={editingEvent ? `edit-${editingEvent.id}` : `new-${selectedDay ?? "blank"}`}
            initialEvent={editingEvent}
            defaultDay={selectedDay}
            calendar={formCalendar}
            onCalendarChange={handleCalendarChange}
            teams={teams}
            onSave={handleSave}
            onClear={clearForm}
          />
        </div>

        {/* right card: details of the clicked event */}
        <div className="calendar-card">
          <h3>Event details</h3>
          {selectedEvent ? (
            <div className="event-details">
              <div className="event-title-row">
                <strong>{selectedEvent.title || "Untitled"}</strong>
                <span className={`calendar-event ${selectedEvent.importance}`}>
                  {importanceLabel(selectedEvent.importance)}
                </span>
              </div>
              <p className="calendar-note">{formatWhen(selectedEvent)}</p>
              <p className="calendar-note">
                {selectedTeam ? `Team: ${selectedTeam.name}` : "My calendar"} · made by {authorName}
              </p>
              {selectedEvent.description && <p>{selectedEvent.description}</p>}

              {selectedTeam ? (
                <>
                  <div className="event-answers">
                    {ANSWERS.map((a) => (
                      <button
                        type="button"
                        key={a.id}
                        className={myAnswer === a.id ? "active" : ""}
                        onClick={() => respond(selectedEvent.id, a.id)}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                  <ul className="event-people">
                    {selectedTeam.members.map((m) => {
                      const answer = selectedEvent.responses.find((r) => r.user_id === m.user_id)?.response;
                      const name = m.name || m.email;
                      return (
                        <li key={m.id}>
                          <span className="avatar">{(name || "?")[0]}</span>
                          <span className="person">{name}</span>
                          <span className={`answer ${answer ?? "none"}`}>{answerLabel(answer)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <p className="calendar-note">Only you can see this event.</p>
              )}

              {canManage ? (
                <div className="event-actions">
                  <button type="button" onClick={() => handleEdit(selectedEvent)}>Edit</button>
                  <button type="button" className="danger" onClick={() => handleDelete(selectedEvent)}>
                    {confirmDeleteId === selectedEvent.id ? "Click again to confirm" : "Delete"}
                  </button>
                </div>
              ) : (
                <p className="calendar-note">
                  Only the person who made it, or the team owner, can change this event.
                </p>
              )}
            </div>
          ) : (
            <p className="calendar-note">
              Select an event on the calendar to see the details and who is coming.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The add / edit form                                                 */
/* ------------------------------------------------------------------ */
function EventForm({ initialEvent, defaultDay, calendar, onCalendarChange, teams, onSave, onClear }) {
  const isEditing = Boolean(initialEvent);

  const [title, setTitle] = useState(initialEvent?.title ?? "");
  const [start, setStart] = useState(
    initialEvent ? toInputValue(initialEvent.starts_at) : defaultDay ? `${defaultDay}T09:00` : ""
  );
  const [end, setEnd] = useState(
    initialEvent ? toInputValue(initialEvent.ends_at) : defaultDay ? `${defaultDay}T10:00` : ""
  );
  const [importance, setImportance] = useState(initialEvent?.importance ?? "low");
  const [allDay, setAllDay] = useState(initialEvent?.all_day ?? false);
  const [description, setDescription] = useState(initialEvent?.description ?? "");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // the box shows the page's choice, or the event's own calendar when editing
  const shownCalendar = isEditing ? initialEvent.team_id ?? "mine" : calendar;
  const shownTeam = teams.find((t) => t.id === shownCalendar);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setFormError("Enter a title first");
      return;
    }

    let from = start;
    let to = end;
    if (allDay) {
      const day = (start || defaultDay || dayKey(new Date())).slice(0, 10);
      from = `${day}T00:00`;
      to = `${day}T23:59`;
    } else {
      if (!start) {
        setFormError("Pick a start time");
        return;
      }
      if (!end || end < start) {
        setFormError("The end can't be before the start");
        return;
      }
    }

    const values = {
      title: title.trim(),
      description: description.trim(),
      importance,
      starts_at: new Date(from).toISOString(),
      ends_at: new Date(to).toISOString(),
      all_day: allDay,
    };
    if (!isEditing) values.team_id = calendar === "mine" ? null : calendar;

    setSaving(true);
    await onSave(values);
    setSaving(false);
  };

  return (
    <form className="event-form" onSubmit={handleSubmit}>
      <input
        value={title}
        onChange={(e) => { setTitle(e.target.value); setFormError(""); }}
        placeholder="Event title"
        aria-label="Event title"
      />

      <div className="form-row">
        <label>
          Starts
          <input
            type="datetime-local"
            value={start}
            disabled={allDay}
            onChange={(e) => { setStart(e.target.value); setFormError(""); }}
          />
        </label>
        <label>
          Ends
          <input
            type="datetime-local"
            value={end}
            disabled={allDay}
            onChange={(e) => { setEnd(e.target.value); setFormError(""); }}
          />
        </label>
      </div>

      <div className="form-row">
        <select value={importance} onChange={(e) => setImportance(e.target.value)} aria-label="Importance">
          {IMPORTANCE_LEVELS.map((l) => (
            <option key={l.id} value={l.id}>{l.label}</option>
          ))}
        </select>
        <select
          value={shownCalendar}
          onChange={(e) => onCalendarChange(e.target.value)}
          disabled={isEditing}
          aria-label="Calendar"
          title={isEditing ? "An event can't be moved to another calendar" : ""}
        >
          <option value="mine">My calendar</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>Team: {t.name}</option>
          ))}
        </select>
      </div>

      <p className="calendar-note">
        {shownTeam
          ? `Everyone in ${shownTeam.name} can see this event.`
          : "Only you can see this event."}
      </p>
      {teams.length === 0 && (
        <p className="calendar-note">
          You're not in a team yet. Create one on the Teams page to share events.
        </p>
      )}

      <label className="all-day">
        <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
        All day
      </label>

      <textarea
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description"
        aria-label="Description"
      />

      {formError && <p role="alert" className="form-error">{formError}</p>}

      <div className="form-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : isEditing ? "Save changes" : "Save event"}
        </button>
        <button type="button" onClick={onClear}>{isEditing ? "Cancel" : "Clear"}</button>
      </div>
    </form>
  );
}