import { useState } from "react";
import AccountMenu from "./AccountMenu";
import LabelManager from "./LabelManager";

function Sidebar({
  folders,
  selectedFolder,
  onSelectFolder,
  notes,
  renamingFolderId,
  renameFolderName,
  onRenameFolderNameChange,
  onStartRenameFolder,
  onSaveRenameFolder,
  onCancelRenameFolder,
  onRequestDeleteFolder,
  folderName,
  onFolderNameChange,
  folderError,
  onCreateFolder,
  user,
  theme,
  onLogin,
  onRegister,
  onLogout,
  onToggleTheme,
  onUpdateProfile,
  account, onPasswordChanged,
  labels,
  onAddLabel,
  onRenameLabel,
  onDeleteLabel
}) {
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  return (
    <aside className="sidebar">
      <h2>My Notes</h2>

      {folders.map(folder => (
        <div
          key={folder.id}
          className={`folder-item ${selectedFolder === folder.id ? "active" : ""}`}
        >
          {renamingFolderId === folder.id ? (
            <input
              className="rename-folder-input"
              value={renameFolderName}
              autoFocus
              onChange={event => onRenameFolderNameChange(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter") onSaveRenameFolder();
                if (event.key === "Escape") onCancelRenameFolder();
              }}
              onBlur={onSaveRenameFolder}
            />
          ) : (
            <button
              className="folder-select"
              onClick={() => onSelectFolder(folder.id)}
              onDoubleClick={() => onStartRenameFolder(folder)}
              title="Double-click to rename"
            >
              <span>📁</span>
              {folder.name}
              <span className="folder-count">
                {notes.filter(note => note.folderId === folder.id).length}
              </span>
            </button>
          )}

          <button
            className="folder-delete"
            title="Delete folder"
            onClick={() => onRequestDeleteFolder(folder.id)}
          >
            ×
          </button>
        </div>
      ))}

      <div className="create-folder">
        <input
          type="text"
          placeholder="Folder name..."
          value={folderName}
          onChange={event => onFolderNameChange(event.target.value)}
          onKeyDown={event => event.key === "Enter" && onCreateFolder()}
        />

        <button onClick={onCreateFolder}>+ Create Folder</button>

        {folderError && <p className="folder-error">{folderError}</p>}
      </div>

      <LabelManager labels={labels} onAdd={onAddLabel} onRename={onRenameLabel} onDelete={onDeleteLabel} />

      <div className="sidebar-account-area">
        {showAccountMenu && (
          <AccountMenu
            user={user}
            theme={theme}
            onLogin={onLogin}
            onRegister={onRegister}
            onLogout={onLogout}
            onToggleTheme={onToggleTheme} onUpdateProfile={onUpdateProfile} account={account} onPasswordChanged={onPasswordChanged}
            onClose={() => setShowAccountMenu(false)}
          />
        )}
        <button
          className="sidebar-account-button"
          onClick={() => setShowAccountMenu(open => !open)}
          aria-expanded={showAccountMenu}
        >
          <span className="account-avatar">
            {user?.avatar ? <img src={user.avatar} alt="Profile" /> : user ? user.name.charAt(0).toUpperCase() : "?"}
          </span>
          <span className="sidebar-account-text">
            <strong>{user ? user.name : "Guest account"}</strong>
            <small>{user ? user.email : "Log in or register"}</small>
          </span>
          <span className="sidebar-account-chevron">›</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
