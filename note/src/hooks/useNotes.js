import { useState } from "react";

const now = () => new Date().toISOString();

const initialNotes = [
  { id: 1, title: "Shopping list", content: "- Milk\n- Eggs\n- Bread", date: "Nov 23, 2026", color: "yellow", folderId: 1, createdAt: "2026-11-23T09:00:00.000Z", updatedAt: "2026-11-23T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 2, title: "Project ideas", content: "Ideas for my next project...", date: "Nov 22, 2026", color: "green", folderId: 2, createdAt: "2026-11-22T09:00:00.000Z", updatedAt: "2026-11-22T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 3, title: "Study notes", content: "Learn React components and props.", date: "Nov 21, 2026", color: "blue", folderId: 2, createdAt: "2026-11-21T09:00:00.000Z", updatedAt: "2026-11-21T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 4, title: "Work reminder", content: "Finish my tasks.", date: "Nov 20, 2026", color: "pink", folderId: 3, createdAt: "2026-11-20T09:00:00.000Z", updatedAt: "2026-11-20T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 5, title: "Gym plan", content: "Mon: legs\nWed: back\nFri: chest", date: "Nov 19, 2026", color: "purple", folderId: 1, createdAt: "2026-11-19T09:00:00.000Z", updatedAt: "2026-11-19T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 6, title: "Gift ideas", content: "Book, mug, small plant.", date: "Nov 18, 2026", color: "pink", folderId: 1, createdAt: "2026-11-18T09:00:00.000Z", updatedAt: "2026-11-18T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 7, title: "Homework", content: "Math page 45, due Friday.", date: "Nov 18, 2026", color: "yellow", folderId: 2, createdAt: "2026-11-18T08:00:00.000Z", updatedAt: "2026-11-18T08:00:00.000Z", attachments: [], labelIds: [] },
  { id: 8, title: "Exam dates", content: "Math: Dec 5\nHistory: Dec 8", date: "Nov 17, 2026", color: "purple", folderId: 2, createdAt: "2026-11-17T09:00:00.000Z", updatedAt: "2026-11-17T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 9, title: "Team meeting", content: "Tomorrow at 3 PM, room B.", date: "Nov 17, 2026", color: "blue", folderId: 3, createdAt: "2026-11-17T08:00:00.000Z", updatedAt: "2026-11-17T08:00:00.000Z", attachments: [], labelIds: [] },
  { id: 10, title: "Email Sam", content: "Send the report draft.", date: "Nov 16, 2026", color: "green", folderId: 3, createdAt: "2026-11-16T09:00:00.000Z", updatedAt: "2026-11-16T09:00:00.000Z", attachments: [], labelIds: [] },
  { id: 11, title: "Private diary", content: "Only people with the password can read this.", date: "Nov 15, 2026", color: "gray", folderId: 1, createdAt: "2026-11-15T09:00:00.000Z", updatedAt: "2026-11-15T09:00:00.000Z", attachments: [], labelIds: [], passwordHash: "louDhmmFMUbMa7g8S3SH4A4UcAHjFO7EiwtxbfbU7ds=", passwordSalt: "KC+R5N20P6O7LkUdMW3qMA==" }
];

const initialLabels = [
  { id: 1, name: "Important" },
  { id: 2, name: "Personal" },
  { id: 3, name: "School" }
];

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

function useNotes() {
  const [notes, setNotes] = useState(initialNotes);
  const [labels, setLabels] = useState(initialLabels);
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
