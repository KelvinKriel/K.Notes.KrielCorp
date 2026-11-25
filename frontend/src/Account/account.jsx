import { useEffect, useRef, useState } from "react";
import { useAccount } from "./useAccount.js";
import "./account.css";

export default function Account() {
  const { account, loading, error, saveAccount, uploadIcon, regenerateInviteCode } = useAccount();

  if (loading) return <p>Loading...</p>;
  if (!account) return <p role="alert">{error || "No account found."}</p>;

  return (
    <AccountEditor
      key={account.id}
      account={account}
      error={error}
      saveAccount={saveAccount}
      uploadIcon={uploadIcon}
      regenerateInviteCode={regenerateInviteCode}
    />
  );
}

function AccountEditor({ account, error, saveAccount, uploadIcon, regenerateInviteCode }) {
  // state: changes, and the screen must redraw
  const [name, setName] = useState(account.name);
  const [company, setCompany] = useState(account.company);
  const [pendingFile, setPendingFile] = useState(null);   // a picture chosen but not saved yet
  const [previewUrl, setPreviewUrl] = useState("");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const fileRef = useRef(null);

  // frees the memory of an old preview when it changes or the page closes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // derived: worked out from the values above, so they are not state
  const hasChanges = name.trim() !== account.name || company.trim() !== account.company;
  const shownIcon = previewUrl || account.icon;
  const initial = (account.name || account.email || "?")[0].toUpperCase();

  // handlers
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    e.target.value = "";   // lets you pick the same file again later
  };

  const handleCancelIcon = () => {
    setPendingFile(null);
    setPreviewUrl("");
  };

  const handleSaveIcon = async () => {
    const ok = await uploadIcon(pendingFile);
    if (ok) handleCancelIcon();
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    const ok = await saveAccount({ name: name.trim(), company: company.trim() });
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };
  
  const handleCopy = async () => {
    await navigator.clipboard.writeText(account.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // two clicks, because the old code stops working
  const handleRegenerate = async () => {
    if (!confirmRegenerate) {
      setConfirmRegenerate(true);
      setTimeout(() => setConfirmRegenerate(false), 3000);
      return;
    }
    setConfirmRegenerate(false);
    await regenerateInviteCode();
  };

  return (
    <section className="account-page">
      {error && <p role="alert" className="account-error">{error}</p>}

      <div className="account-card icon-holder">
        <div className="account-icon">
          {shownIcon ? <img src={shownIcon} alt="Your icon" /> : <span>{initial}</span>}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={handleFileChange}
        />

        <div className="account-actions">
          <button type="button" onClick={() => fileRef.current.click()}>Change icon</button>
          {pendingFile && (
            <>
              <button type="button" onClick={handleSaveIcon}>Save icon</button>
              <button type="button" onClick={handleCancelIcon}>Cancel</button>
            </>
          )}
        </div>
      </div>

      <form className="account-card account-info" onSubmit={handleSaveAccount}>
        <h3>Account information</h3>

        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label>
          Email
          <input value={account.email} readOnly />
        </label>

        <label>
          Company
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company name"
          />
        </label>

        <div className="account-actions">
          <button type="submit" disabled={!hasChanges}>Save account</button>
          {saved && <span className="account-note">Saved</span>}
        </div>
      </form>

      <div className="account-card">
        <h3>Your invite code</h3>
        <p className="account-note">
          Share it so people can add you as a contact. Anyone who has it can add you, so keep it private.
        </p>
        <code className="invite-code">{account.invite_code}</code>
        <div className="account-actions">
          <button type="button" onClick={handleCopy}>{copied ? "Copied" : "Copy"}</button>
          <button type="button" className="danger" onClick={handleRegenerate}>
            {confirmRegenerate ? "Click again to confirm" : "Make a new code"}
          </button>
        </div>
      </div>
    </section>
  );
}