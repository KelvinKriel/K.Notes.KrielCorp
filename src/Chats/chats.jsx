import { useEffect, useRef, useState } from "react";
import { useAuth } from "../Auth/useAuth.js";
import { useChat } from "./useChats.js";
import { useContacts } from "./useContacts.js";
import { usePresence } from "./usePresence.js";
import { useTeams } from "../Teams/useTeams.js";
import "./chats.css";

const STATUS_LABELS = {
  available: "Available",
  busy: "Busy",
  away: "Away",
  offline: "Offline",
};

export default function Chats() {
  const { user } = useAuth();
  const { contacts, error: contactsError, addContact, renameContact, deleteContact } = useContacts();
  const { teams, error: teamsError, createTeam, deleteTeam, addMemberByCode, leaveTeam } = useTeams();
  const { availabilityOf, myStatus, setMyStatus } = usePresence();

  const [tab, setTab] = useState("contacts");          // "contacts" | "teams"
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selected, setSelected] = useState(null);      // { type: "direct" | "team", id }
  const [menuFor, setMenuFor] = useState(null);        // id of the item whose ⋮ menu is open
  const [dialog, setDialog] = useState(null);          // the pop-up that is open, if any
  const [dialogValue, setDialogValue] = useState("");
  const [draft, setDraft] = useState("");

  const { messages, loading: chatLoading, error: chatError, sendMessage } = useChat(selected);
  const listRef = useRef(null);

  // Close a ⋮ menu when you click anywhere else
  useEffect(() => {
    if (!menuFor) return;
    const close = () => setMenuFor(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuFor]);

  // Keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, selected]);

  const selectedContact =
    selected?.type === "direct" ? contacts.find((c) => c.contact_id === selected.id) : null;
  const selectedTeam =
    selected?.type === "team" ? teams.find((t) => t.id === selected.id) : null;
  const chatTitle = selectedContact?.name ?? selectedTeam?.name ?? "";
  const chatSubtitle = selectedContact
    ? STATUS_LABELS[availabilityOf(selectedContact.contact_id)]
    : selectedTeam
      ? `${selectedTeam.members.length} members`
      : "";

  // ---- pop-up dialog (one component for every action) ----
  const openDialog = (config) => {
    setDialogValue(config.initial ?? "");
    setDialog(config);
  };

  const submitDialog = async (e) => {
    e.preventDefault();
    const ok = await dialog.onSubmit(dialogValue.trim());
    if (ok !== false) setDialog(null);
  };

  // ---- actions ----
  const addContactDialog = () =>
    openDialog({
      title: "Add contact",
      label: "Their invite code",
      placeholder: "Paste the code from their Account page",
      submitLabel: "Add",
      onSubmit: (value) => addContact(value),
    });

  const addTeamDialog = () =>
    openDialog({
      title: "Create team",
      label: "Team name",
      placeholder: "e.g. Marketing",
      submitLabel: "Create",
      onSubmit: (value) => createTeam(value),
    });

  const editContactDialog = (contact) =>
    openDialog({
      title: "Edit contact",
      label: "Name",
      initial: contact.name,
      submitLabel: "Save",
      onSubmit: (value) => renameContact(contact.id, value),
    });

  const deleteContactDialog = (contact) =>
    openDialog({
      title: "Delete contact",
      message: `Remove ${contact.name} from your contacts?`,
      submitLabel: "Delete",
      danger: true,
      onSubmit: async () => {
        const ok = await deleteContact(contact.id);
        if (ok && selected?.id === contact.contact_id) setSelected(null);
        return ok;
      },
    });

  const inviteDialog = (team) =>
    openDialog({
      title: `Invite to ${team.name}`,
      label: "Their invite code",
      placeholder: "Paste the code from their Account page",
      submitLabel: "Invite",
      onSubmit: (value) => addMemberByCode(team.id, value),
    });

  const deleteTeamDialog = (team) =>
    openDialog({
      title: "Delete team",
      message: `Delete ${team.name} and all of its messages?`,
      submitLabel: "Delete",
      danger: true,
      onSubmit: async () => {
        const ok = await deleteTeam(team.id);
        if (ok && selected?.id === team.id) setSelected(null);
        return ok;
      },
    });

  const leaveTeamDialog = (team) =>
    openDialog({
      title: "Leave team",
      message: `Leave ${team.name}?`,
      submitLabel: "Leave",
      danger: true,
      onSubmit: async () => {
        const ok = await leaveTeam(team.id);
        if (ok && selected?.id === team.id) setSelected(null);
        return ok;
      },
    });

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft;
    if (!text.trim()) return;
    setDraft("");
    const ok = await sendMessage(text);
    if (!ok) setDraft(text);   // put it back if it failed
  };

  const toggleMenu = (e, id) => {
    e.stopPropagation();   // stops the click from closing the menu straight away
    setMenuFor((current) => (current === id ? null : id));
  };

  const sidebarError = contactsError || teamsError;

  return (
    <div className="chats-layout">
      {/* ---------------- sidebar ---------------- */}
      <aside className={sidebarOpen ? "chat-sidebar open" : "chat-sidebar"}>
        <div className="chat-sidebar-top">
          <select
            className="chat-status-select"
            value={myStatus}
            onChange={(e) => setMyStatus(e.target.value)}
            aria-label="Your availability"
          >
            <option value="available">Available</option>
            <option value="busy">Busy</option>
            <option value="away">Away</option>
          </select>
          <button
            type="button"
            className="chat-add-btn"
            onClick={tab === "contacts" ? addContactDialog : addTeamDialog}
            aria-label={tab === "contacts" ? "Add contact" : "Create team"}
            title={tab === "contacts" ? "Add contact" : "Create team"}
          >
            +👤
          </button>
        </div>

        <div className="chat-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "contacts"}
            className={tab === "contacts" ? "active" : ""}
            onClick={() => setTab("contacts")}
          >
            Contacts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "teams"}
            className={tab === "teams" ? "active" : ""}
            onClick={() => setTab("teams")}
          >
            Teams
          </button>
        </div>

        {sidebarError && !dialog && <p role="alert" className="chat-error">{sidebarError}</p>}

        <ul className="chat-list">
          {tab === "contacts" && contacts.length === 0 && (
            <li className="chat-note">No contacts yet. Press +👤 and paste an invite code.</li>
          )}

          {tab === "contacts" && contacts.map((c) => {
            const state = availabilityOf(c.contact_id);
            return (
              <li
                key={c.id}
                className={`chat-item${selected?.id === c.contact_id ? " active" : ""}`}
              >
                <button
                  type="button"
                  className="chat-item-main"
                  onClick={() => setSelected({ type: "direct", id: c.contact_id })}
                >
                  <span className={`dot ${state}`} title={STATUS_LABELS[state]} />
                  <span className="chat-item-text">
                    <strong>{c.name}</strong>
                    <small>{STATUS_LABELS[state]}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="chat-item-menu-btn"
                  aria-label={`Options for ${c.name}`}
                  onClick={(e) => toggleMenu(e, c.id)}
                >
                  ⋮
                </button>
                {menuFor === c.id && (
                  <ul className="chat-item-menu" role="menu">
                    <li><button type="button" role="menuitem" onClick={() => editContactDialog(c)}>Edit</button></li>
                    <li><button type="button" role="menuitem" className="danger" onClick={() => deleteContactDialog(c)}>Delete</button></li>
                  </ul>
                )}
              </li>
            );
          })}

          {tab === "teams" && teams.length === 0 && (
            <li className="chat-note">No teams yet. Press +👤 to create one.</li>
          )}

          {tab === "teams" && teams.map((t) => {
            const online = t.members.filter((m) => availabilityOf(m.user_id) !== "offline").length;
            const isOwner = t.owner_id === user?.id;
            return (
              <li
                key={t.id}
                className={`chat-item${selected?.id === t.id ? " active" : ""}`}
              >
                <button
                  type="button"
                  className="chat-item-main"
                  onClick={() => setSelected({ type: "team", id: t.id })}
                >
                  <span className={`dot ${online > 0 ? "available" : "offline"}`} />
                  <span className="chat-item-text">
                    <strong>{t.name}</strong>
                    <small>{online} of {t.members.length} online</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="chat-item-menu-btn"
                  aria-label={`Options for ${t.name}`}
                  onClick={(e) => toggleMenu(e, t.id)}
                >
                  ⋮
                </button>
                {menuFor === t.id && (
                  <ul className="chat-item-menu" role="menu">
                    {isOwner && (
                      <li><button type="button" role="menuitem" onClick={() => inviteDialog(t)}>Invite</button></li>
                    )}
                    {!isOwner && (
                      <li><button type="button" role="menuitem" onClick={() => leaveTeamDialog(t)}>Leave</button></li>
                    )}
                    {isOwner && (
                      <li><button type="button" role="menuitem" className="danger" onClick={() => deleteTeamDialog(t)}>Delete</button></li>
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </aside>

      {/* ---------------- conversation ---------------- */}
      <section className="chat-main">
        <header className="chat-main-header">
          <button
            type="button"
            className="chat-toggle"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Show or hide the list"
          >
            ☰
          </button>
          {selected ? (
            <div>
              <h2>{chatTitle}</h2>
              <small>{chatSubtitle}</small>
            </div>
          ) : (
            <h2>Chats</h2>
          )}
        </header>

        {selected ? (
          <>
            {/* the first child gets margin-top:auto, so messages stack from the bottom up */}
            <div className="chat-messages" ref={listRef}>
              {chatLoading && <p className="chat-note">Loading...</p>}
              {!chatLoading && messages.length === 0 && (
                <p className="chat-note">No messages yet. Say hello!</p>
              )}
              {messages.map((m) => {
                const mine = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`chat-message ${mine ? "mine" : "theirs"}`}>
                    {selected.type === "team" && (
                      <span className="chat-sender">{m.sender_name}</span>
                    )}
                    <p>{m.text}</p>
                    <time>
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </div>
                );
              })}
            </div>

            {chatError && <p role="alert" className="chat-error">{chatError}</p>}

            <form className="chat-composer" onSubmit={handleSend}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                aria-label="Message"
              />
              <button type="submit" disabled={!draft.trim()}>Send</button>
            </form>
          </>
        ) : (
          <p className="chat-empty">Select a contact or a team to start chatting.</p>
        )}
      </section>

      {/* ---------------- pop-up ---------------- */}
      {dialog && (
        <div className="chat-backdrop" onClick={() => setDialog(null)}>
          <form
            className="chat-dialog"
            onSubmit={submitDialog}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>{dialog.title}</h3>
            {dialog.message && <p>{dialog.message}</p>}
            {dialog.label && (
              <label>
                <span>{dialog.label}</span>
                <input
                  autoFocus
                  value={dialogValue}
                  onChange={(e) => setDialogValue(e.target.value)}
                  placeholder={dialog.placeholder}
                  required
                />
              </label>
            )}
            {sidebarError && <p role="alert" className="chat-error">{sidebarError}</p>}
            <div className="chat-dialog-actions">
              <button type="button" onClick={() => setDialog(null)}>Cancel</button>
              <button type="submit" className={dialog.danger ? "danger" : ""}>
                {dialog.submitLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}