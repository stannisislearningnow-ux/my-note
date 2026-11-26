import { useState } from "react";
import PasswordDialog from "./PasswordDialog";
import { hashPassword, verifyPassword, validateNewPassword } from "../utils/passwordLock";

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function NoteEditor({
  editingNoteId, newTitle, onTitleChange, newContent, onContentChange,
  newColor, onColorChange, noteError, onClearError, onCancel, onSave,
  attachments = [], onAddAttachments, onRemoveAttachment,
  labels = [], selectedLabelIds = [], onToggleLabel,
  lock = null, onLockChange = () => {}
}) {
  const [lockDialog, setLockDialog] = useState(null); // "set" | "change" | "disable" | null
  const isLocked = Boolean(lock?.passwordHash);

  const colors = ["yellow", "green", "pink", "blue", "purple", "violet", "teal", "cyan", "orange", "gold", "gray"];

  async function saveNewPassword(values) {
    const problem = validateNewPassword(values.password, values.confirm);
    if (problem) return problem;
    onLockChange(await hashPassword(values.password));
    setLockDialog(null);
    return "";
  }

  async function checkCurrentPassword(values) {
    const correct = await verifyPassword(values.current, lock);
    return correct ? "" : "Current password is incorrect.";
  }

  const dialogs = {
    set: {
      title: "Set a password",
      description: "This password belongs to this note only. You will need it to open, edit or delete the note.",
      fields: [
        { name: "password", label: "New password" },
        { name: "confirm", label: "Confirm password" }
      ],
      submitLabel: "Lock note",
      onSubmit: saveNewPassword
    },
    change: {
      title: "Change password",
      description: "Enter the current password, then choose a new one.",
      fields: [
        { name: "current", label: "Current password" },
        { name: "password", label: "New password" },
        { name: "confirm", label: "Confirm new password" }
      ],
      submitLabel: "Change password",
      onSubmit: async values => (await checkCurrentPassword(values)) || saveNewPassword(values)
    },
    disable: {
      title: "Turn off protection?",
      description: "Enter the password to remove the lock. Anyone will then be able to open this note.",
      fields: [{ name: "current", label: "Current password" }],
      submitLabel: "Turn off",
      onSubmit: async values => {
        const problem = await checkCurrentPassword(values);
        if (problem) return problem;
        onLockChange(null);
        setLockDialog(null);
        return "";
      }
    }
  };

  return (
    <>
      <div className="note-editor">
        <h2>{editingNoteId !== null ? "Edit Note" : "Create a new note"}</h2>
        <input type="text" placeholder="Note title..." value={newTitle}
          onChange={event => { onTitleChange(event.target.value); onClearError(""); }} />
        <textarea placeholder="Write something..." value={newContent}
          onChange={event => { onContentChange(event.target.value); onClearError(""); }} />

        <div className="note-editor-section">
          <label className="editor-section-title">Attachments</label>
          <p className="editor-help">Add one or multiple images, videos, or files. Maximum 10 MB per item in this local demo.</p>
          <label className="attachment-picker">
            <span>＋ Add attachments</span>
            <input type="file" multiple accept="image/*,video/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.zip" onChange={event => {
              onAddAttachments(event.target.files);
              event.target.value = "";
            }} />
          </label>
          {attachments.length > 0 && (
            <div className="attachment-list">
              {attachments.map(file => (
                <div className="attachment-item" key={file.id}>
                  {file.type?.startsWith("image/") ? <img src={file.dataUrl} alt={file.name} /> :
                    file.type?.startsWith("video/") ? <span className="attachment-file-icon">▶</span> :
                    <span className="attachment-file-icon">📎</span>}
                  <div className="attachment-file-info">
                    <strong title={file.name}>{file.name}</strong>
                    <small>{formatSize(file.size)}</small>
                  </div>
                  <button type="button" className="attachment-remove" onClick={() => onRemoveAttachment(file.id)} aria-label={`Remove ${file.name}`}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {labels.length > 0 && (
          <div className="note-editor-section">
            <label className="editor-section-title">Labels</label>
            <div className="note-label-options">
              {labels.map(label => (
                <label className="note-label-choice" key={label.id}>
                  <input type="checkbox" checked={selectedLabelIds.includes(label.id)}
                    onChange={() => onToggleLabel(label.id)} />
                  {label.name}
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="note-editor-section">
          <label className="editor-section-title">Password protection</label>
          {isLocked ? (
            <>
              <p className="editor-help">
                🔒 This note is locked. Its password is needed to open, edit or delete it.
              </p>
              <div className="lock-actions">
                <button type="button" onClick={() => setLockDialog("change")}>Change password</button>
                <button type="button" className="lock-remove" onClick={() => setLockDialog("disable")}>
                  Turn off protection
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="editor-help">Give this note its own password.</p>
              <div className="lock-actions">
                <button type="button" onClick={() => setLockDialog("set")}>🔒 Lock with a password</button>
              </div>
            </>
          )}
          <p className="editor-help">Password changes are applied when you save the note.</p>
        </div>

        <div className="note-color-picker">
          <label>Choose note color</label>
          <div className="color-options">
            {colors.map(color => (
              <button key={color} type="button"
                className={`color-option ${color} ${newColor === color ? "selected" : ""}`}
                title={color} aria-label={`Choose ${color} note color`}
                aria-pressed={newColor === color} onClick={() => onColorChange(color)} />
            ))}
          </div>
        </div>

        {noteError && <p className="note-error">{noteError}</p>}
        <div className="note-editor-buttons">
          <button className="cancel-note-button" onClick={onCancel}>Cancel</button>
          <button className="save-note-button" onClick={onSave}>{editingNoteId !== null ? "Save Changes" : "Create"}</button>
        </div>
      </div>
      {lockDialog && (
        <PasswordDialog {...dialogs[lockDialog]} onCancel={() => setLockDialog(null)} />
      )}
    </>
  );
}

export default NoteEditor;
