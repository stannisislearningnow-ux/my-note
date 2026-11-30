import { useEffect, useRef, useState } from "react";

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

function useNoteEditor({ selectedFolder, setNotes, labels = [], defaultColor = "purple" }) {
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [noteError, setNoteError] = useState("");
  const [newColor, setNewColor] = useState("purple");
  const [attachments, setAttachments] = useState([]);
  const [selectedLabelIds, setSelectedLabelIds] = useState([]);
  const [lock, setLock] = useState(null); // { passwordHash, passwordSalt } or null

  const lastSaved = useRef(null);
  const draftId = useRef(null);
  function openNewNote() {
    draftId.current = null; lastSaved.current = null;
    setEditingNoteId(null); setNewTitle(""); setNewContent("");
    setNewColor(defaultColor); setAttachments([]); setSelectedLabelIds([]);
    setLock(null);
    setNoteError(""); setShowNoteForm(true);
  }

  function editNote(note) {
    draftId.current = note.id; lastSaved.current = JSON.stringify([note.title, note.content, note.color, note.attachments || [], note.labelIds || [], note.passwordHash || null, note.passwordSalt || null]);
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
    setNewColor(defaultColor); setAttachments([]); setSelectedLabelIds([]);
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

  useEffect(() => {
    if (!showNoteForm) return;
    if (!newTitle.trim()) { setNoteError("Note title cannot be empty!"); return; }
    if (!newContent.trim()) {
      setNoteError("Note content cannot be empty."); return;
    }

    const validLabelIds = selectedLabelIds.filter(id => labels.some(label => label.id === id));
    const snapshot = JSON.stringify([newTitle.trim(), newContent.trim(), newColor, attachments, validLabelIds, lock?.passwordHash ?? null, lock?.passwordSalt ?? null]);
    if (snapshot === lastSaved.current) return;
    lastSaved.current = snapshot; setNoteError("");
    const timestamp = new Date().toISOString();
    const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    if (draftId.current !== null) {
      const id = draftId.current;
      setNotes(current => current.map(note => note.id === id
        ? { ...note, title: newTitle.trim(), content: newContent.trim(), color: newColor,
            date, updatedAt: timestamp, attachments, labelIds: validLabelIds,
            passwordHash: lock?.passwordHash ?? null, passwordSalt: lock?.passwordSalt ?? null }
        : note));
    } else {
      const id = crypto.randomUUID(); draftId.current = id; setEditingNoteId(id);
      setNotes(current => [...current, {
        id, title: newTitle.trim(), content: newContent.trim(),
        date, color: newColor, folderId: selectedFolder, attachments,
        labelIds: validLabelIds, createdAt: timestamp, updatedAt: timestamp,
        pinned: false, pinnedAt: null,
        passwordHash: lock?.passwordHash ?? null, passwordSalt: lock?.passwordSalt ?? null
      }]);
    }
  }, [showNoteForm, newTitle, newContent, newColor, attachments, selectedLabelIds, lock, selectedFolder, labels, setNotes]);

  return {
    showNoteForm, editingNoteId, newTitle, setNewTitle, newContent, setNewContent,
    noteError, setNoteError, newColor, setNewColor, attachments, addAttachments,
    removeAttachment, selectedLabelIds, toggleLabel, openNewNote, editNote,
    lock, setLock, closeEditor
  };
}

export default useNoteEditor;
