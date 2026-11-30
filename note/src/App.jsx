import { useEffect, useMemo, useState } from "react";
import "./App.css";
import {request} from "./services/auth/remoteAuthProvider";
import useWorkspaceSync from "./hooks/useWorkspaceSync";
import SharingPanel from "./components/SharingPanel";
import Note from "./components/Note";
import Sidebar from "./components/Sidebar";
import NoteEditor from "./components/NoteEditor";
import DeleteModal from "./components/DeleteModal";
import PasswordDialog from "./components/PasswordDialog";
import useNotes from "./hooks/useNotes";
import useFolders from "./hooks/useFolders";
import useNoteEditor from "./hooks/useNoteEditor";
import useNoteAccess from "./hooks/useNoteAccess";
import { isNoteLocked } from "./utils/passwordLock";

const ACCESS_TEXT = {
  open: "to view or edit it",
  delete: "to delete it",
  pin: "to pin or unpin it"
};

// `account` comes from AuthGate, which only renders App for a signed-in user.
function App({ account, workspace, initialSync }) {
  const {
    notes, setNotes, labels, addLabel, renameLabel, deleteLabel,
    noteToDelete, requestDeleteNote, cancelDeleteNote, confirmDeleteNote,
    togglePinNote, deleteNotesInFolder, getNotesInFolder
  } = useNotes(workspace);

  const folders = useFolders({ onDeleteFolder: deleteNotesInFolder, workspace });
  const editor = useNoteEditor({ selectedFolder: folders.selectedFolder, setNotes, labels, defaultColor:account.user.preferences?.defaultColor });
  // Locked notes ask for their password before open / delete / pin.
  const access = useNoteAccess({
    onOpen: editor.editNote,
    onDelete: note => requestDeleteNote(note.id),
    onPin: note => togglePinNote(note.id)
  });

  const [themeReady,setThemeReady]=useState(false);
  useEffect(()=>{account.setTheme(workspace.theme);setThemeReady(true)},[]);
  const sync=useWorkspaceSync(account.user.id,initialSync,{folders:folders.folders,notes,labels,theme:account.theme},themeReady);
  const saveStatus=sync.status,queue=sync.queue;
  const [sharing,setSharing]=useState(false);
  async function safeLogout(){await queue.current;if(!navigator.onLine||saveStatus!=="Saved"){alert("Connect and synchronize your notes before logging out.");return;}await account.logout();}
  const [verificationMessage,setVerificationMessage]=useState("");
  async function changePassword(details){await queue.current;if(saveStatus!=="Saved")throw new Error("Wait for your notes to finish saving.");await request("/auth/password",{method:"POST",body:JSON.stringify(details)});localStorage.removeItem("note-app-auth-token");localStorage.removeItem("note-cached-user");account.setUser(null);}
  const [view, setView] = useState("grid");
  const [filterIds, setFilterIds] = useState([]);
  const activeFilters = filterIds.filter(id => labels.some(label => label.id === id));
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchText.trim().toLowerCase()), 300);
    return () => window.clearTimeout(timeout);
  }, [searchText]);

  const currentFolder = folders.currentFolder;
  const displayedNotes = useMemo(() => {
    const folderNotes = getNotesInFolder(folders.selectedFolder);

    return folderNotes.filter(note => {
      const searchable = isNoteLocked(note)
        ? note.title || ""
        : `${note.title || ""} ${note.content || ""}`;
      return searchable.toLowerCase().includes(debouncedSearch) && activeFilters.every(id => (note.labelIds || []).includes(id));
    });
  }, [notes, folders.selectedFolder, debouncedSearch, filterIds, labels]);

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
    <div style={{"--note-font-size":`${account.user.preferences?.fontSize||16}px`}} className={`app-layout ${account.theme === "dark" ? "theme-dark" : ""}`}>
      <Sidebar
        account={account} onPasswordChanged={changePassword} user={account.user} theme={account.theme}
        onLogin={account.login} onRegister={account.register}
        onUpdateProfile={account.updateProfile} onLogout={safeLogout} onToggleTheme={account.toggleTheme}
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
        labels={labels} onAddLabel={addLabel} onRenameLabel={renameLabel} onDeleteLabel={id => { setFilterIds(current => current.filter(item => item !== id)); deleteLabel(id); }}
      />

      <main className="main-content">
        {!account.user.verified && <div className="verification-banner" role="status">Your account is not verified. Check your email to activate it. <button onClick={async()=>{try{await request("/auth/resend",{method:"POST"});setVerificationMessage("Verification email sent.")}catch(e){setVerificationMessage(e.message)}}}>Resend email</button> <button onClick={async()=>{try{account.setUser((await request("/auth/me")).user)}catch(e){setVerificationMessage(e.message)}}}>Refresh status</button> {verificationMessage}</div>}
        <p className="sync-status" role="status">{sync.online?'Online':'Offline'} · {saveStatus} {saveStatus!=="Saved" && <><button onClick={sync.retry}>Retry</button> <button onClick={sync.exportBackup}>Export backup</button></>} {saveStatus.startsWith('Conflict')&&<button onClick={()=>sync.useServer().catch(e=>alert(e.message))}>Use server version</button>}</p>
        <button className="sharing-toggle" aria-expanded={sharing} onClick={()=>setSharing(v=>!v)}>{sharing?'Close sharing':'Shared notes / Share a note'}</button>
        {sharing&&<SharingPanel notes={notes} saved={saveStatus==='Saved'} online={sync.online}/>}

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
          <div className="view-toggle"><button aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button><button aria-pressed={view === "list"} onClick={() => setView("list")}>List</button></div>
          <span className="sort-hint">Pinned first · Then most recently updated</span>
        </div>

        <div className="label-filters"><strong>Filter labels:</strong><button aria-pressed={!activeFilters.length} onClick={() => setFilterIds([])}>All</button>{labels.map(label => <button key={label.id} aria-pressed={activeFilters.includes(label.id)} onClick={() => setFilterIds(current => current.includes(label.id) ? current.filter(id => id !== label.id) : [...current, label.id])}>{label.name}</button>)}</div>
        {editor.showNoteForm && (
          <NoteEditor
            editingNoteId={editor.editingNoteId} newTitle={editor.newTitle}
            onTitleChange={editor.setNewTitle} newContent={editor.newContent}
            onContentChange={editor.setNewContent} newColor={editor.newColor}
            onColorChange={editor.setNewColor} noteError={editor.noteError}
            onClearError={editor.setNoteError} onCancel={editor.closeEditor}
            attachments={editor.attachments}
            onAddAttachments={editor.addAttachments} onRemoveAttachment={editor.removeAttachment}
            labels={labels} selectedLabelIds={editor.selectedLabelIds} onToggleLabel={editor.toggleLabel}
            lock={editor.lock} onLockChange={editor.setLock}
          />
        )}

        <div className={`note-container ${view === "list" ? "note-list" : ""}`}>
          {displayedNotes.length > 0 ? displayedNotes.map(note => (
            <Note key={note.id} note={note} labels={labels}
              onClick={() => access.request("open", note)}
              onDelete={() => access.request("delete", note)}
              onTogglePin={() => access.request("pin", note)} />
          )) : (
            <div className="empty-folder">
              <h3>{(debouncedSearch || activeFilters.length) ? "No matching notes" : "This folder is empty"}</h3>
              <p>{(debouncedSearch || activeFilters.length) ? "Try another keyword." : "Create a note to get started!"}</p>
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
