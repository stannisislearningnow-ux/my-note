import { useState } from "react";

const now = () => new Date().toISOString();

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    const aPinned = Boolean(a.pinned);
    const bPinned = Boolean(b.pinned);
    if (aPinned !== bPinned) return Number(bPinned) - Number(aPinned);
    if (aPinned && bPinned) {
      return new Date(b.pinnedAt || 0) - new Date(a.pinnedAt || 0);
    }
    return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
  });
}

function useNotes(workspace) {
  const [notes, setNotes] = useState(workspace.notes);
  const [labels, setLabels] = useState(workspace.labels);
  const [noteToDelete, setNoteToDelete] = useState(null);

  function requestDeleteNote(id) { setNoteToDelete(id); }
  function cancelDeleteNote() { setNoteToDelete(null); }

  function confirmDeleteNote() {
    if (noteToDelete === null) return;
    setNotes(current => current.filter(note => note.id !== noteToDelete));
    setNoteToDelete(null);
  }

  function togglePinNote(id) {
    const pinnedAt = now();
    setNotes(current => current.map(note => {
      if (note.id !== id) return note;
      const willPin = !note.pinned;
      return { ...note, pinned: willPin, pinnedAt: willPin ? pinnedAt : null };
    }));
  }

  function deleteNotesInFolder(folderId) {
    setNotes(current => current.filter(note => note.folderId !== folderId));
  }

  function addLabel(name) {
    const cleanName = name.trim();
    if (!cleanName) return "Label name cannot be empty.";
    if (labels.some(label => label.name.toLowerCase() === cleanName.toLowerCase())) return "That label already exists.";
    setLabels(current => [...current, { id: Date.now(), name: cleanName }]);
    return "";
  }

  function renameLabel(id, name) {
    const cleanName = name.trim();
    if (!cleanName) return "Label name cannot be empty.";
    if (labels.some(label => label.id !== id && label.name.toLowerCase() === cleanName.toLowerCase())) return "That label already exists.";
    setLabels(current => current.map(label => label.id === id ? { ...label, name: cleanName } : label));
    return "";
  }

  function deleteLabel(id) {
    setLabels(current => current.filter(label => label.id !== id));
    setNotes(current => current.map(note => ({ ...note, labelIds: (note.labelIds || []).filter(labelId => labelId !== id) })));
  }

  function getNotesInFolder(folderId) {
    return sortNotes(notes.filter(note => note.folderId === folderId));
  }

  return {
    notes, setNotes, labels, addLabel, renameLabel, deleteLabel,
    noteToDelete, requestDeleteNote, cancelDeleteNote, confirmDeleteNote,
    togglePinNote, deleteNotesInFolder, getNotesInFolder
  };
}

export default useNotes;
