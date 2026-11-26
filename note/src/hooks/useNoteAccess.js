import { useState } from "react";
import { isNoteLocked, verifyPassword } from "../utils/passwordLock";

// Guards note actions. An unlocked note runs the action straight away.
// A locked note first asks for its password.
function useNoteAccess({ onOpen, onDelete, onPin }) {
  const [pending, setPending] = useState(null); // { type, note }
  const actions = { open: onOpen, delete: onDelete, pin: onPin };

  function request(type, note) {
    if (isNoteLocked(note)) {
      setPending({ type, note });
    } else {
      actions[type](note);
    }
  }

  function cancel() {
    setPending(null);
  }

  async function submit(values) {
    const correct = await verifyPassword(values.password, pending.note);
    if (!correct) return "Incorrect password. Please try again.";

    const { type, note } = pending;
    setPending(null);
    actions[type](note);
    return "";
  }

  return { pending, request, cancel, submit };
}

export default useNoteAccess;
