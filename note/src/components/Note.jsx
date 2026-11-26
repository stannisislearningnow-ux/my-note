import "./Note.css";

function Note({ note, labels = [], onClick, onDelete, onTogglePin }) {
  const {
    title,
    content,
    date,
    color = "yellow",
    pinned = false,
    attachments = [],
    labelIds = []
  } = note;

  const locked = Boolean(note.passwordHash);
  const noteLabels = labels.filter(label => labelIds.includes(label.id));
  const previewAttachments = locked ? [] : attachments.slice(0, 3);
  const remainingAttachments = attachments.length - previewAttachments.length;

  return (
    <article className={`note ${color}`} onClick={onClick}>
      <button
        className="note-delete"
        title="Delete note"
        onClick={event => {
          event.stopPropagation();
          onDelete();
        }}
      >
        ×
      </button>

      <div className="note-title-row">
        <button
          className={`note-pin ${pinned ? "pinned" : ""}`}
          title={pinned ? "Unpin note" : "Pin note"}
          onClick={event => {
            event.stopPropagation();
            onTogglePin();
          }}
        >
          {pinned ? "📌" : "📍"}
        </button>
        <h3>{title}</h3>
        {locked && <span className="note-lock-badge" title="Password-protected">🔒</span>}
      </div>

      {locked ? (
        <p className="note-locked-text">This note is locked. Enter its password to open it.</p>
      ) : (
        content && <p>{content}</p>
      )}

      {previewAttachments.length > 0 && (
        <div className="note-attachment-previews" onClick={event => event.stopPropagation()}>
          {previewAttachments.map(file => (
            <div className="note-attachment-preview" key={file.id} title={file.name}>
              {file.type?.startsWith("image/") && file.dataUrl ? (
                <img src={file.dataUrl} alt={file.name} loading="lazy" />
              ) : file.type?.startsWith("video/") && file.dataUrl ? (
                <video
                  src={file.dataUrl}
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  aria-label={`Video attachment: ${file.name}`}
                />
              ) : (
                <div className="note-file-preview">
                  <span className="note-file-preview-icon">📎</span>
                  <span className="note-file-preview-name">{file.name}</span>
                </div>
              )}
            </div>
          ))}
          {remainingAttachments > 0 && (
            <span className="note-attachment-more">+{remainingAttachments} more</span>
          )}
        </div>
      )}

      {noteLabels.length > 0 && (
        <div className="note-label-list">
          {noteLabels.map(label => (
            <span className="note-label-chip" key={label.id}>{label.name}</span>
          ))}
        </div>
      )}

      <span className="note-date">{date}</span>
    </article>
  );
}

export default Note;
