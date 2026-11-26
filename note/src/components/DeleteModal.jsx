function DeleteModal({ title, children, onCancel, onConfirm }) {
  return (
    <div className="delete-overlay" onClick={onCancel}>
      <div className="delete-modal" onClick={event => event.stopPropagation()}>
        <h2>{title}</h2>
        <p>{children}</p>

        <div className="delete-modal-actions">
          <button className="delete-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button className="delete-confirm" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteModal;
