import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./signup.css";

function SignUp() {
  const navigate = useNavigate();
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");

  const handleSignUp = (event) => {
    event.preventDefault();
    navigate("/brainstorms");
  };

  return (
    <main className="signup-page">
      <section className="signup-card">
        <p className="signup-eyebrow">KNotes</p>
        <h1>Create your account</h1>
        <p className="signup-subtitle">A thoughtful space for your notes and plans.</p>
        <form className="signup-form" onSubmit={handleSignUp}>
          <label className="signup-field">
            <span>Name</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              value={newUserName}
              onChange={(event) => setNewUserName(event.target.value)}
              required
            />
          </label>
          <label className="signup-field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={newUserEmail}
              onChange={(event) => setNewUserEmail(event.target.value)}
              required
            />
          </label>
          <label className="signup-field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Create a password"
              value={newUserPassword}
              onChange={(event) => setNewUserPassword(event.target.value)}
              required
            />
          </label>
          <button type="submit">Create account</button>
        </form>
      </section>
    </main>
  );
}

export default SignUp;
