import { useState } from "react";
import { NavLink, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import "../SignUp/signup.jsx";
import "./frontpage.css";

const NAV_ITEMS = [
  { id: "brainstorms", label: "Brainstorms", path: "/brainstorms" },
  { id: "chats",       label: "Chats",       path: "/chats" },
  { id: "calendar",    label: "Calendar",    path: "/calendar" },
  { id: "plans",       label: "Final Plan Sheets", path: "/plans" },
  { id: "account",     label: "Account",     path: "/account" },
  { id: "settings",    label: "Settings",    path: "/settings" },
];
const Placeholder = ({ name }) => <p>{name} page coming soon</p>;

function Frontpage() {
  // Hook results
  const navigate = useNavigate();
  const location = useLocation();

  // TEMPORARY: replace with useAuth() once authContext exists
  const user = {
    username: SignUp.newUserName,
    email: SignUp.newUserEmail,
  };
  const signOut = async () => {};

  // State
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Derived values
  const activeItem = NAV_ITEMS.find((i) => location.pathname.startsWith(i.path));
  const displayName = user.username || user.email;

  // Handlers
  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const handleSignOut = async () => {
    await signOut();
    navigate("/signup");
  };

  return (
    <div className="layout">
      <aside className={sidebarOpen ? "sidebar open" : "sidebar"}>
        <p>{displayName}</p>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.id} to={item.path}>{item.label}</NavLink>
        ))}
        <button onClick={handleSignOut}>Sign out</button>
      </aside>

      <main>
        <button onClick={toggleSidebar}>☰</button>
        <h1>{activeItem?.label ?? "Home"}</h1>
        <Routes>
          <Route path="/" element={<Navigate to="/plans" replace />} />
          <Route path="/plans" element={<Placeholder name="Final Plan Sheets" />} />
          <Route path="/brainstorms" element={<Placeholder name="Brainstorms" />} />
          <Route path="/chats" element={<Placeholder name="Chats" />} />
          <Route path="/calendar" element={<Placeholder name="Calendar" />} />
          <Route path="/account" element={<Placeholder name="Account" />} />
          <Route path="/settings" element={<Placeholder name="Settings" />} />
        </Routes>      
      </main>
    </div>
  );
}

export default Frontpage;