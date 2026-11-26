import { useState } from "react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      dataUrl: reader.result
    });
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function useNoteEditor({ selectedFolder, setNotes, labels = [] }) {
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [noteError, setNoteError] = useState("");
  const [newColor, setNewColor] = useState("purple");
  const [attachments, setAttachments] = useState([]);
  const [selectedLabelIds, setSelectedLabelIds] = useState([]);
  const [lock, setLock] = useState(null); // { passwordHash, passwordSalt } or null

  function openNewNote() {
    setEditingNoteId(null); setNewTitle(""); setNewContent("");
    setNewColor("purple"); setAttachments([]); setSelectedLabelIds([]);
    setLock(null);
    setNoteError(""); setShowNoteForm(true);
  }

  function editNote(note) {
    setEditingNoteId(note.id); setNewTitle(note.title); setNewContent(note.content);
    setNewColor(note.color); setAttachments(note.attachments || []);
    setSelectedLabelIds(note.labelIds || []);
    setLock(note.passwordHash
      ? { passwordHash: note.passwordHash, passwordSalt: note.passwordSalt }
      : null);
    setNoteError(""); setShowNoteForm(true);
  }

  function closeEditor() {
    setShowNoteForm(false); setNewTitle(""); setNewContent("");
    setNewColor("purple"); setAttachments([]); setSelectedLabelIds([]);
    setLock(null);
    setNoteError(""); setEditingNoteId(null);
  }

  async function addAttachments(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const tooLarge = files.find(file => file.size > MAX_FILE_SIZE);
    if (tooLarge) {
      setNoteError(`${tooLarge.name} is larger than 10 MB. Please choose a smaller file.`);
      return;
    }
    try {
      const loaded = await Promise.all(files.map(readFile));
      setAttachments(current => [...current, ...loaded]);
      setNoteError("");
    } catch (error) {
      setNoteError(error.message);
    }
  }

  function removeAttachment(id) {
    setAttachments(current => current.filter(file => file.id !== id));
  }

  function toggleLabel(id) {
    setSelectedLabelIds(current => current.includes(id)
      ? current.filter(labelId => labelId !== id)
      : [...current, id]);
  }

  function saveNote() {
    if (!newTitle.trim()) { setNoteError("Note title cannot be empty!"); return; }
    if (!newContent.trim() && attachments.length === 0) {
      setNoteError("Add some note content or at least one attachment."); return;
    }

    const timestamp = new Date().toISOString();
    const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    if (editingNoteId !== null) {
      setNotes(current => current.map(note => note.id === editingNoteId
        ? { ...note, title: newTitle.trim(), content: newContent.trim(), color: newColor,
            date, updatedAt: timestamp, attachments, labelIds: selectedLabelIds,
            passwordHash: lock?.passwordHash ?? null, passwordSalt: lock?.passwordSalt ?? null }
        : note));
    } else {
      setNotes(current => [...current, {
        id: Date.now(), title: newTitle.trim(), content: newContent.trim(),
        date, color: newColor, folderId: selectedFolder, attachments,
        labelIds: selectedLabelIds, createdAt: timestamp, updatedAt: timestamp,
        pinned: false, pinnedAt: null,
        passwordHash: lock?.passwordHash ?? null, passwordSalt: lock?.passwordSalt ?? null
      }]);
    }
    closeEditor();
  }

  return {
    showNoteForm, editingNoteId, newTitle, setNewTitle, newContent, setNewContent,
    noteError, setNoteError, newColor, setNewColor, attachments, addAttachments,
    removeAttachment, selectedLabelIds, toggleLabel, openNewNote, editNote,
    lock, setLock, closeEditor, saveNote
  };
}

export default useNoteEditor;
