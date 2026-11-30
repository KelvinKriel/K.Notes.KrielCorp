import { useState } from "react";
import { NavLink, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../Auth/useAuth.js";
import { useAccount } from "../Account/useAccount.js";
import SignIn from "../SignUp/SignIn/SignIn.jsx";
import Plans from "../Plans/plans.jsx";
import Notes from "../Notes/notes.jsx";
import NotesList from "../Notes/NotesList.jsx"
import Brainstorms from "../Brainstorms/brainstorms.jsx";
import BrainstormList from "../Brainstorms/BrainstormList/brainstormList.jsx";
import Chats from "../Chats/chats.jsx";
import Calendar from "../Calender/calendar.jsx";
import Teams from "../Teams/teams.jsx";
import Account from "../Account/account.jsx";
import "./frontpage.css";

const NAV_ITEMS = [
  { id: "plans",       label: "Final Plan Sheets", path: "/plans" },
  { id: "brainstorms", label: "Brainstorms", path: "/brainstormList" },
  { id: "chats",       label: "Chats",       path: "/chats" },
  { id: "notes",       label: "Notes",       path: "/notes" },
  { id: "calendar",    label: "Calendar",    path: "/calendar" },
  { id: "teams",       label: "Teams",       path: "/teams" },
  { id: "account",     label: "Account",     path: "/account" },
  { id: "settings",    label: "Settings",    path: "/settings" },
];
const Placeholder = ({ name }) => <p>{name} page coming soon</p>;
function Frontpage() {
  const { account } = useAccount();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, signOut } = useAuth();

  // State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [authError, setAuthError] = useState("");

  // Derived values
  const activeItem = NAV_ITEMS.find((i) => location.pathname.startsWith(i.path));
  const displayName = user?.user_metadata?.name ?? user?.email;
  const avatarInitial = (account?.name || displayName || "?")[0].toUpperCase();

  // Handlers
  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const handleSignOut = async () => {
    setAuthError("");
    try {
      await signOut();
      navigate("/signin");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign out. Please try again.");
    }
  };

  // Early returns (always AFTER all hooks)
  if (loading) return <p>Loading...</p>;

  // Signed out: no sidebar, only the signup page
  if (!user) {
    return (
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route path="*" element={<Navigate to="/signin" replace />} />
      </Routes>
    );
  }

  // Signed in: sidebar and pages
  return (
    <div className={sidebarOpen ? "layout" : "layout sidebar-collapsed"}>
      <aside className={sidebarOpen ? "sidebar open" : "sidebar"}>
        <div className="logo-placeholder">
          {account?.icon
            ? <img src={account.icon} alt={`${account.name || "Account"} icon`} className="logo-img" />
            : <span aria-hidden="true">{avatarInitial}</span>}
        </div>
        <p>{displayName}</p>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.id} to={item.path}>{item.label}</NavLink>
        ))}
        <button onClick={handleSignOut}>Sign out</button>
      </aside>

      <main>
        <button onClick={toggleSidebar}>☰</button>
        {authError && <p role="alert">{authError}</p>}
        <h1>{activeItem?.label ?? "Home"}</h1>
        <Routes>
          <Route path="/" element={<Navigate to="/plans" replace />} />
          <Route path="/signin" element={<Navigate to="/plans" replace />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/brainstormList" element={<BrainstormList />} />
          <Route path="/brainstorms/:planId" element={<Brainstorms />} />
          <Route path="/notes" element={<NotesList />} />
          <Route path="/notes/:planId" element={<Notes />} />
          <Route path="/chats" element={<Chats />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/account" element={<Account />} />
          <Route path="/settings" element={<Placeholder name="Settings" />} />
        </Routes>
      </main>
    </div>
  );
}

export default Frontpage;