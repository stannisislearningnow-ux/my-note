import { useEffect, useMemo, useState } from "react";
import "./App.css";
import Note from "./components/Note";
import Sidebar from "./components/Sidebar";
import NoteEditor from "./components/NoteEditor";
import DeleteModal from "./components/DeleteModal";
import PasswordDialog from "./components/PasswordDialog";
import useNotes from "./hooks/useNotes";
import useFolders from "./hooks/useFolders";
import useNoteEditor from "./hooks/useNoteEditor";
import useAccount from "./hooks/useAccount";
import useNoteAccess from "./hooks/useNoteAccess";
import { isNoteLocked } from "./utils/passwordLock";

const ACCESS_TEXT = {
  open: "to view or edit it",
  delete: "to delete it",
  pin: "to pin or unpin it"
};

function App() {
  const account = useAccount();
  const {
    notes, setNotes, labels, addLabel, renameLabel, deleteLabel,
    noteToDelete, requestDeleteNote, cancelDeleteNote, confirmDeleteNote,
    togglePinNote, deleteNotesInFolder, getNotesInFolder
  } = useNotes();

  const folders = useFolders({ onDeleteFolder: deleteNotesInFolder });
  const editor = useNoteEditor({ selectedFolder: folders.selectedFolder, setNotes, labels });
  // Locked notes ask for their password before open / delete / pin.
  const access = useNoteAccess({
    onOpen: editor.editNote,
    onDelete: note => requestDeleteNote(note.id),
    onPin: note => togglePinNote(note.id)
  });

  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchText.trim().toLowerCase()), 300);
    return () => window.clearTimeout(timeout);
  }, [searchText]);

  const currentFolder = folders.currentFolder;
  const displayedNotes = useMemo(() => {
    const folderNotes = getNotesInFolder(folders.selectedFolder);
    if (!debouncedSearch) return folderNotes;
    return folderNotes.filter(note => {
      const searchable = isNoteLocked(note)
        ? note.title || ""
        : `${note.title || ""} ${note.content || ""}`;
      return searchable.toLowerCase().includes(debouncedSearch);
    });
  }, [notes, folders.selectedFolder, debouncedSearch]);

  function requestFolderDeletion(folderId) {
    const lockedCount = notes.filter(note => note.folderId === folderId && isNoteLocked(note)).length;
    if (lockedCount > 0) {
      folders.setFolderError(
        `This folder has ${lockedCount} locked note${lockedCount > 1 ? "s" : ""}. Turn off their protection before deleting the folder.`
      );
      return;
    }
    folders.requestDeleteFolder(folderId);
  }

  function confirmFolderDeletion() {
    if (folders.selectedFolder === folders.folderToDelete) editor.closeEditor();
    folders.confirmDeleteFolder();
  }

  return (
    <div className={`app-layout ${account.theme === "dark" ? "theme-dark" : ""}`}>
      <Sidebar
        user={account.user} theme={account.theme}
        onLogin={account.login} onRegister={account.register}
        onLogout={account.logout} onToggleTheme={account.toggleTheme}
        folders={folders.folders} selectedFolder={folders.selectedFolder}
        onSelectFolder={folderId => { folders.setSelectedFolder(folderId); editor.closeEditor(); }}
        notes={notes} renamingFolderId={folders.renamingFolderId}
        renameFolderName={folders.renameFolderName}
        onRenameFolderNameChange={folders.setRenameFolderName}
        onStartRenameFolder={folders.startRenameFolder}
        onSaveRenameFolder={folders.saveRenameFolder}
        onCancelRenameFolder={folders.cancelRenameFolder}
        onRequestDeleteFolder={requestFolderDeletion}
        folderName={folders.folderName}
        onFolderNameChange={value => { folders.setFolderName(value); folders.setFolderError(""); }}
        folderError={folders.folderError} onCreateFolder={folders.createFolder}
        labels={labels} onAddLabel={addLabel} onRenameLabel={renameLabel} onDeleteLabel={deleteLabel}
      />

      <main className="main-content">
        <header className="main-header">
          <div>
            <h1>{currentFolder ? currentFolder.name : "No folder selected"}</h1>
            <p>{displayedNotes.length} notes</p>
          </div>
          {currentFolder && <button className="create-note-button" onClick={editor.openNewNote}>+ Create Note</button>}
        </header>

        <div className="notes-toolbar">
          <label className="note-search">
            <span>⌕</span>
            <input type="search" placeholder="Search notes by title or content..." value={searchText}
              onChange={event => setSearchText(event.target.value)} />
            {searchText && <button onClick={() => setSearchText("")} aria-label="Clear search">×</button>}
          </label>
          <span className="sort-hint">Pinned first · Then most recently updated</span>
        </div>

        {editor.showNoteForm && (
          <NoteEditor
            editingNoteId={editor.editingNoteId} newTitle={editor.newTitle}
            onTitleChange={editor.setNewTitle} newContent={editor.newContent}
            onContentChange={editor.setNewContent} newColor={editor.newColor}
            onColorChange={editor.setNewColor} noteError={editor.noteError}
            onClearError={editor.setNoteError} onCancel={editor.closeEditor}
            onSave={editor.saveNote} attachments={editor.attachments}
            onAddAttachments={editor.addAttachments} onRemoveAttachment={editor.removeAttachment}
            labels={labels} selectedLabelIds={editor.selectedLabelIds} onToggleLabel={editor.toggleLabel}
            lock={editor.lock} onLockChange={editor.setLock}
          />
        )}

        <div className="note-container">
          {displayedNotes.length > 0 ? displayedNotes.map(note => (
            <Note key={note.id} note={note} labels={labels}
              onClick={() => access.request("open", note)}
              onDelete={() => access.request("delete", note)}
              onTogglePin={() => access.request("pin", note)} />
          )) : (
            <div className="empty-folder">
              <h3>{debouncedSearch ? "No matching notes" : "This folder is empty"}</h3>
              <p>{debouncedSearch ? "Try another keyword." : "Create a note to get started!"}</p>
            </div>
          )}
        </div>
      </main>

      {folders.folderToDelete !== null && (
        <DeleteModal title="Delete folder?" onCancel={folders.cancelDeleteFolder} onConfirm={confirmFolderDeletion}>
          Are you sure you want to permanently delete <strong>{folders.folders.find(folder => folder.id === folders.folderToDelete)?.name}</strong> and all notes inside it?
        </DeleteModal>
      )}
      {access.pending && (
        <PasswordDialog
          title="Enter password"
          description={`Enter the password for “${access.pending.note.title}” ${ACCESS_TEXT[access.pending.type]}.`}
          fields={[{ name: "password", label: "Password" }]}
          submitLabel="Unlock"
          onSubmit={access.submit}
          onCancel={access.cancel}
        />
      )}
      {noteToDelete !== null && (
        <DeleteModal title="Delete note?" onCancel={cancelDeleteNote} onConfirm={confirmDeleteNote}>
          This will permanently delete <strong>{notes.find(note => note.id === noteToDelete)?.title}</strong>. This can't be undone.
        </DeleteModal>
      )}
    </div>
  );
}

export default App;
