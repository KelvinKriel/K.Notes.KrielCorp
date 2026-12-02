import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../Auth/useAuth.js";
import "../signup.css";

export function ForgotPasswordPage() {
  const { sendResetCode, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState("email"); // "email" then "code"
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSendCode = async (event) => {
    event.preventDefault();
    setError(""); setMessage(""); setSubmitting(true);
    try {
      await sendResetCode(email);
      setMessage("If that email is registered, we sent a 6-digit code.");
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();
    setError(""); setSubmitting(true);
    try {
      await resetPassword(email, code.trim(), newPassword);
      navigate("/signin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset the password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="signup-page">
      <section className="signup-card">
        <p className="signup-eyebrow">K-Notes</p>
        <h1>Reset password</h1>

        {step === "email" ? (
          <form className="signup-form" onSubmit={handleSendCode}>
            <label className="signup-field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" required />
            </label>
            {error && <p className="signup-message signup-error" role="alert">{error}</p>}
            <button type="submit" disabled={submitting}>
              {submitting ? "Sending..." : "Send code"}
            </button>
          </form>
        ) : (
          <form className="signup-form" onSubmit={handleReset}>
            {message && <p className="signup-message">{message}</p>}
            <label className="signup-field">
              <span>6-digit code</span>
              <input type="text" inputMode="numeric" autoComplete="one-time-code"
                value={code} onChange={(e) => setCode(e.target.value)} required />
            </label>
            <label className="signup-field">
              <span>New password</span>
              <input type="password" autoComplete="new-password" minLength={6}
                value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </label>
            {error && <p className="signup-message signup-error" role="alert">{error}</p>}
            <button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Change password"}
            </button>
          </form>
        )}

        <Link to="/signin">Back to sign in</Link>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;