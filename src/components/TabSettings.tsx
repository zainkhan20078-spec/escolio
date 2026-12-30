import { useId, useState, type FormEvent } from "react";
import { DEFAULT_NOTEBOOK_SUBJECTS, getNotebookSubjects, type FeatureToggles, type Notebook } from "../storage/db";
import { Modal } from "./shell/Modal";

interface TabSettingsProps {
  notebook: Notebook;
  onClose: () => void;
  onSave: (payload: { name: string; featureToggles: FeatureToggles }) => Promise<void>;
}

/** Notebook settings. Mount with key={notebook.id} so the fields start from that notebook. */
export function TabSettings({ notebook, onClose, onSave }: TabSettingsProps) {
  const titleId = useId();
  const [name, setName] = useState(notebook.name);
  // Start from the subjects the notebook really has: archiving one does not update its toggle.
  const [toggles, setToggles] = useState<FeatureToggles>(() => {
    const kinds = new Set(getNotebookSubjects(notebook).map((subject) => subject.kind));
    return {
      math: kinds.has("math"),
      physics: kinds.has("physics"),
      lengua: kinds.has("lengua"),
      aiChat: kinds.has("aiChat"),
    };
  });
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await onSave({ name: name.trim() || notebook.name, featureToggles: toggles });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal className="modal" labelledBy={titleId} onClose={onClose}>
      <form className="modal-body" onSubmit={(event) => void submit(event)}>
        <h2 id={titleId}>Notebook settings</h2>
        <label className="field">
          <span>Name</span>
          <input className="input" value={name} onChange={(event) => setName(event.target.value)} data-autofocus />
        </label>
        <fieldset className="settings-subjects">
          <legend>Subjects shown</legend>
          {DEFAULT_NOTEBOOK_SUBJECTS.map((subject) => {
            const key = subject.kind as keyof FeatureToggles;
            return (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={toggles[key]}
                  onChange={() => setToggles((current) => ({ ...current, [key]: !current[key] }))}
                />
                {subject.name}
              </label>
            );
          })}
        </fieldset>
        <p className="field-hint">Subjects you turn off are archived. Their notes are kept.</p>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
