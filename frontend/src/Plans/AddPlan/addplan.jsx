import { useEffect, useRef, useState } from "react";
import "./addplan.css";

function AddPlan({ fields, initialValue, onAdd, onClose }) {
  const dialogRef = useRef(null);
  const isEditing = Boolean(initialValue);
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map(({ id }) => [id, initialValue?.[id] ?? ""]))
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const handleChange = (id, value) => {
    setValues((currentValues) => ({ ...currentValues, [id]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onAdd(values);
  };

  return (
    <dialog
      className="add-plan-dialog"
      ref={dialogRef}
      aria-labelledby="add-plan-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="add-plan-window">
        <header className="add-plan-header">
          <div>
            <p className="add-plan-eyebrow">{isEditing ? "Edit plan" : "New plan"}</p>
            <h2 id="add-plan-title">Plan details</h2>
            <p>Fill in the sections you need, then save your plan.</p>
          </div>
          <button
            className="add-plan-close"
            type="button"
            onClick={onClose}
            aria-label="Close add plan window"
          >
            ×
          </button>
        </header>

        <form className="add-plan-form" onSubmit={handleSubmit}>
          <div className="add-plan-fields">
            {fields.map(({ id, label, placeholder, multiline, type = "text" }) => (
              <label className="add-plan-field" key={id} htmlFor={`new-plan-${id}`}>
                <span>{label}</span>
                {multiline ? (
                  <textarea
                    id={`new-plan-${id}`}
                    value={values[id]}
                    onChange={(event) => handleChange(id, event.target.value)}
                    placeholder={placeholder}
                    rows={3}
                  />
                ) : (
                  <input
                    id={`new-plan-${id}`}
                    type={type}
                    value={values[id]}
                    onChange={(event) => handleChange(id, event.target.value)}
                    placeholder={placeholder}
                  />
                )}
              </label>
            ))}
          </div>
          <footer className="add-plan-actions">
            <button className="add-plan-cancel" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="add-plan-submit" type="submit">
              {isEditing ? "Save changes" : "Save plan"}
            </button>
          </footer>
        </form>
      </div>
    </dialog>
  );
}

export default AddPlan;
