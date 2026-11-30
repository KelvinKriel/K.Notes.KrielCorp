import { useState } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { useAuth } from "../Auth/useAuth.js";
import "./signup.css";

export default function SignUpPage() {
  const { user, signUp } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  
  if (user) return <Navigate to="/plans" replace />;
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const data = await signUp(email, password, name);
      if (data.session) {
        navigate("/plans");
      } else {
        setMessage("Check your email for a confirmation link to finish creating your account.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-up failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="signup-page">
      <section className="signup-card">
        <p className="signup-eyebrow">K-Notes</p>
        <h1>Create your account</h1>
        <p className="signup-subtitle">A thoughtful space for your notes and plans.</p>
        <form className="signup-form" onSubmit={handleSubmit}>
          <label className="signup-field">
            <span>Name</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </label>
          <label className="signup-field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="signup-field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
          </label>
          {error && <p className="signup-message signup-error" role="alert">{error}</p>}
          {message && <p className="signup-message" role="status">{message}</p>}
          <button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create account"}
          </button>
          <Link to="/signin">Already have an account? Sign in</Link>
        </form>
      </section>
    </main>
  );
}