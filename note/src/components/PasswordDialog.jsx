import { useState } from "react";

// Generic password prompt. `fields` is a list of { name, label }.
// `onSubmit(values)` returns an error message, or "" when it succeeded.
function PasswordDialog({ title, description, fields, submitLabel = "Continue", onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map(field => [field.name, ""]))
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const message = await onSubmit(values);
    if (message) {
      setError(message);
      setBusy(false);
    }
  }

  return (
    <div
      className="delete-overlay"
      onClick={onCancel}
      onKeyDown={event => event.key === "Escape" && onCancel()}
    >
      <form
        className="delete-modal password-dialog"
        onClick={event => event.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2>🔒 {title}</h2>
        {description && <p>{description}</p>}

        {fields.map((field, index) => (
          <label key={field.name}>
            {field.label}
            <input
              type="password"
              autoFocus={index === 0}
              autoComplete="off"
              value={values[field.name]}
              onChange={event => {
                setValues(current => ({ ...current, [field.name]: event.target.value }));
                setError("");
              }}
            />
          </label>
        ))}

        {error && <p className="password-error" role="alert">{error}</p>}

        <div className="delete-modal-actions">
          <button type="button" className="delete-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="password-submit" disabled={busy}>
            {busy ? "Checking…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PasswordDialog;
