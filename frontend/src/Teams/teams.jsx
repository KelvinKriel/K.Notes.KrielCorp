import { useState } from "react";
import { useAuth } from "../Auth/useAuth.js";
import { usePresence } from "../Chats/usePresence.js";
import { useTeams } from "./useTeams.js";
import "./teams.css";

// never changes
const STATUS_LABELS = {
  available: "Available",
  busy: "Busy",
  away: "Away",
  offline: "Offline",
};

export default function Teams() {
  const { user } = useAuth();
  const { availabilityOf } = usePresence();
  const {
    teams, loading, error,
    createTeam, renameTeam, deleteTeam,
    addMemberByCode, removeMember, leaveTeam,
  } = useTeams();

  const [searchTerm, setSearchTerm] = useState("");
  const [newTeamName, setNewTeamName] = useState("");

  // derived
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleTeams = teams.filter((t) =>
    `${t.name} ${t.members.map((m) => m.name).join(" ")}`
      .toLowerCase()
      .includes(normalizedSearch)
  );

  // handlers
  const handleCreate = async (e) => {
    e.preventDefault();
    const name = newTeamName.trim();
    if (!name) return;
    const ok = await createTeam(name);
    if (ok) setNewTeamName("");
  };

  return (
    <section className="teams-page">
      <form className="team-create" onSubmit={handleCreate}>
        <label>
          <span>Create a team</span>
          <input
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder="Team name"
          />
        </label>
        <button type="submit" disabled={!newTeamName.trim()}>Create team</button>
      </form>

      <label className="teams-search-label">
        <span>Search teams</span>
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by team or member name"
        />
      </label>

      {loading && <p>Loading teams...</p>}
      {error && <p role="alert" className="teams-error">{error}</p>}

      <div className="teams-list">
        {visibleTeams.map((team) => (
          <TeamCard
            key={team.id}
            team={team}
            userId={user?.id}
            availabilityOf={availabilityOf}
            onRename={renameTeam}
            onDelete={deleteTeam}
            onInvite={addMemberByCode}
            onRemoveMember={removeMember}
            onLeave={leaveTeam}
          />
        ))}

        {!loading && visibleTeams.length === 0 && (
          <p className="team-note">
            {teams.length === 0
              ? "No teams yet. Create one above."
              : "No teams match your search."}
          </p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* One team                                                            */
/* ------------------------------------------------------------------ */
function TeamCard({
  team, userId, availabilityOf,
  onRename, onDelete, onInvite, onRemoveMember, onLeave,
}) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(team.name);
  const [inviting, setInviting] = useState(false);
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState(null);   // "delete" | "leave" | null

  // derived
  const isOwner = team.owner_id === userId;
  const online = team.members.filter((m) => availabilityOf(m.user_id) !== "offline").length;

  // handlers
  const submitRename = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await onRename(team.id, name);
    if (ok) setRenaming(false);
  };

  const submitInvite = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    const ok = await onInvite(team.id, code.trim());
    if (ok) {
      setCode("");
      setInviting(false);
    }
  };

  // two clicks, so it works even where window.confirm is blocked
  const handleDangerClick = async (kind) => {
    if (confirm !== kind) {
      setConfirm(kind);
      setTimeout(() => setConfirm(null), 3000);
      return;
    }
    setConfirm(null);
    if (kind === "delete") await onDelete(team.id);
    else await onLeave(team.id);
  };

  return (
    <article className="team-card">
      <header className="team-card-head">
        {renaming ? (
          <form className="team-inline-form" onSubmit={submitRename}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Team name"
              autoFocus
            />
            <button type="submit" disabled={!name.trim()}>Save</button>
            <button type="button" onClick={() => { setRenaming(false); setName(team.name); }}>
              Cancel
            </button>
          </form>
        ) : (
          <div>
            <h3>{team.name || "Untitled team"}</h3>
            <p className="team-note">{online} of {team.members.length} online</p>
          </div>
        )}

        <div className="team-actions">
          {isOwner ? (
            <>
              <button type="button" onClick={() => setRenaming(true)}>Rename</button>
              <button type="button" onClick={() => setInviting((v) => !v)}>Invite</button>
              <button type="button" className="danger" onClick={() => handleDangerClick("delete")}>
                {confirm === "delete" ? "Click again to confirm" : "Delete"}
              </button>
            </>
          ) : (
            <button type="button" className="danger" onClick={() => handleDangerClick("leave")}>
              {confirm === "leave" ? "Click again to confirm" : "Leave"}
            </button>
          )}
        </div>
      </header>

      {inviting && (
        <form className="team-inline-form" onSubmit={submitInvite}>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste their invite code"
            aria-label="Invite code"
            autoFocus
          />
          <button type="submit" disabled={!code.trim()}>Invite</button>
          <button type="button" onClick={() => { setInviting(false); setCode(""); }}>Cancel</button>
        </form>
      )}

      <ul className="team-members">
        {team.members.map((m) => {
          const state = availabilityOf(m.user_id);
          const label = m.name || m.email || "Unknown";
          return (
            <li key={m.id}>
              <span className={`team-dot ${state}`} title={STATUS_LABELS[state]} />
              <span className="team-member-name">
                {label}{m.user_id === userId ? " (you)" : ""}
              </span>
              {m.role === "owner" && <span className="team-badge">Owner</span>}
              <span className="team-note">{STATUS_LABELS[state]}</span>
              {isOwner && m.user_id !== userId && (
                <button
                  type="button"
                  className="team-remove"
                  onClick={() => onRemoveMember(m.id)}
                  aria-label={`Remove ${label}`}
                >
                  Remove
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}