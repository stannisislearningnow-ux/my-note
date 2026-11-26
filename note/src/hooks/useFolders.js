import { useState } from "react";

function useFolders({ onDeleteFolder }) {
  const [folders, setFolders] = useState([
    { id: 1, name: "Personal" },
    { id: 2, name: "School" },
    { id: 3, name: "Work" }
  ]);
  const [selectedFolder, setSelectedFolder] = useState(1);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");
  const [folderToDelete, setFolderToDelete] = useState(null);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [renameFolderName, setRenameFolderName] = useState("");

  function createFolder() {
    const name = folderName.trim();

    if (!name) {
      setFolderError("Folder name cannot be empty!");
      return;
    }

    const alreadyExists = folders.some(
      folder => folder.name.toLowerCase() === name.toLowerCase()
    );

    if (alreadyExists) {
      setFolderError("This folder already exists!");
      return;
    }

    const newFolder = { id: Date.now(), name };
    setFolders(currentFolders => [...currentFolders, newFolder]);
    setFolderName("");
    setFolderError("");
    setSelectedFolder(newFolder.id);
  }

  function startRenameFolder(folder) {
    setRenamingFolderId(folder.id);
    setRenameFolderName(folder.name);
  }

  function saveRenameFolder() {
    if (renamingFolderId === null) return;

    const name = renameFolderName.trim();
    if (!name) return;

    const alreadyExists = folders.some(
      folder =>
        folder.id !== renamingFolderId &&
        folder.name.toLowerCase() === name.toLowerCase()
    );

    if (alreadyExists) {
      window.alert("This folder name already exists!");
      return;
    }

    setFolders(currentFolders =>
      currentFolders.map(folder =>
        folder.id === renamingFolderId ? { ...folder, name } : folder
      )
    );

    setRenamingFolderId(null);
    setRenameFolderName("");
  }

  function cancelRenameFolder() {
    setRenamingFolderId(null);
    setRenameFolderName("");
  }

  function requestDeleteFolder(id) {
    setFolderToDelete(id);
  }

  function cancelDeleteFolder() {
    setFolderToDelete(null);
  }

  function confirmDeleteFolder() {
    if (folderToDelete === null) return;

    const deletedFolderId = folderToDelete;
    const remainingFolders = folders.filter(
      folder => folder.id !== deletedFolderId
    );

    setFolders(remainingFolders);
    onDeleteFolder(deletedFolderId);

    if (selectedFolder === deletedFolderId) {
      setSelectedFolder(remainingFolders.length > 0 ? remainingFolders[0].id : null);
    }

    setFolderToDelete(null);
  }

  const currentFolder = folders.find(folder => folder.id === selectedFolder);

  return {
    folders,
    selectedFolder,
    setSelectedFolder,
    currentFolder,
    folderName,
    setFolderName,
    folderError,
    setFolderError,
    folderToDelete,
    renamingFolderId,
    renameFolderName,
    setRenameFolderName,
    createFolder,
    startRenameFolder,
    saveRenameFolder,
    cancelRenameFolder,
    requestDeleteFolder,
    cancelDeleteFolder,
    confirmDeleteFolder
  };
}

export default useFolders;
