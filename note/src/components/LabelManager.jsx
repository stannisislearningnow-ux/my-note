import { useState } from "react";

function LabelManager({ labels, onAdd, onRename, onDelete }) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState("");

  function add() {
    const message = onAdd(newName);
    setError(message);
    if (!message) setNewName("");
  }

  function saveRename() {
    const message = onRename(editingId, editingName);
    setError(message);
    if (!message) { setEditingId(null); setEditingName(""); }
  }

  return (
    <section className="label-manager">
      <h3 className="sidebar-heading">LABELS</h3>
      {labels.map(label => (
        <div className="label-manager-row" key={label.id}>
          {editingId === label.id ? (
            <input autoFocus value={editingName} onChange={event => setEditingName(event.target.value)}
              onKeyDown={event => event.key === "Enter" && saveRename()} />
          ) : <span className="label-manager-name">🏷 {label.name}</span>}
          {editingId === label.id ? (
            <button title="Save label" onClick={saveRename}>✓</button>
          ) : (
            <button title="Rename label" onClick={() => { setEditingId(label.id); setEditingName(label.name); setError(""); }}>✎</button>
          )}
          <button title="Delete label" onClick={() => onDelete(label.id)}>×</button>
        </div>
      ))}
      <div className="label-add-row">
        <input value={newName} placeholder="New label..." onChange={event => setNewName(event.target.value)}
          onKeyDown={event => event.key === "Enter" && add()} />
        <button onClick={add}>Add</button>
      </div>
      {error && <p className="folder-error">{error}</p>}
    </section>
  );
}

export default LabelManager;
