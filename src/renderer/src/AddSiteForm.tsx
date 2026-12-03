import { useState, type FormEvent } from "react";
import styles from "./App.module.css";

export default function AddSiteForm({ onAdded, onCancel }: { onAdded: () => void; onCancel: () => void }) {
  const [folder, setFolder] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folder) return;

    const data = new FormData(event.currentTarget);
    const addError = await window.api.addSite({
      name: String(data.get("name")).trim(),
      path: folder,
    });
    setError(addError);
    if (!addError) onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className={styles.addForm}>
      <input name="name" placeholder="Client name" aria-label="Client name" required autoFocus />
      <button type="button" className={styles.folderButton} onClick={async () => setFolder((await window.api.pickFolder()) ?? folder)} title={folder ?? undefined}>
        {folder ?? "Choose folder…"}
      </button>
      {error && <p className={styles.formError}>{error}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.secondaryButton} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={styles.primaryButton} disabled={!folder}>
          Add site
        </button>
      </div>
    </form>
  );
}
