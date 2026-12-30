import { useEffect, useState } from "react";
import type { ErrorProfile, Notebook } from "../storage/db";
import { ensureDefaultErrorProfile, getErrorProfiles } from "../typing/mistakeEngine";
import {
  injectProfileIntoNotebook,
  restoreNotebookFromLatestBackup,
  type NotebookTextSnapshot,
} from "../notebook/notebookInjector";

interface DyslexiaTrainerProps {
  notebook: Notebook;
  content: NotebookTextSnapshot;
}

export function DyslexiaTrainer({ notebook, content }: DyslexiaTrainerProps) {
  const [profiles, setProfiles] = useState<ErrorProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const loadProfiles = async () => {
      const defaultId = await ensureDefaultErrorProfile();
      const allProfiles = await getErrorProfiles();
      setProfiles(allProfiles);
      setActiveProfileId((current) => current ?? defaultId);
    };

    void loadProfiles();
  }, []);

  const handleInject = async () => {
    if (!activeProfileId) {
      setStatus("Choose an error profile first.");
      return;
    }

    try {
      setBusy(true);
      await injectProfileIntoNotebook({
        notebook,
        content,
        profileId: activeProfileId,
      });
      setStatus("Practice mistakes added to this notebook's Google Doc. A clean copy is saved on this device.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setStatus(`Could not add mistakes: ${message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    try {
      setBusy(true);
      await restoreNotebookFromLatestBackup(notebook);
      setStatus("Clean notes restored in the Google Doc.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown restore error";
      setStatus(`Could not restore notes: ${message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="practice">
      <p className="panel-note">
        Add deliberate spelling mistakes to this notebook's Google Doc so you can practise spotting them. Formulas,
        links, numbers and accented Spanish words are left alone.
      </p>

      <label className="field">
        <span>Error profile</span>
        <select
          className="input"
          value={activeProfileId ?? ""}
          onChange={(event) => setActiveProfileId(Number(event.target.value))}
        >
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.name}
            </option>
          ))}
        </select>
      </label>

      <div className="practice-actions">
        <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void handleInject()}>
          Add practice mistakes
        </button>
        <button type="button" className="btn" disabled={busy} onClick={() => void handleRestore()}>
          Restore clean notes
        </button>
      </div>

      <p className="panel-note" role="status">
        {status}
      </p>
    </section>
  );
}
