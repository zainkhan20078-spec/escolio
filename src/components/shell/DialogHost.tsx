import { useEffect, useId, useState, type FormEvent } from "react";
import { registerDialogHost, type DialogRequest } from "../ui/dialogs";
import { Modal } from "./Modal";

function DialogForm({ request, onDone }: { request: DialogRequest; onDone: () => void }) {
  const titleId = useId();
  const [value, setValue] = useState(request.kind === "prompt" ? (request.options.initialValue ?? "") : "");
  const danger = request.kind === "confirm" && request.options.tone === "danger";

  const cancel = () => {
    if (request.kind === "confirm") request.resolve(false);
    else if (request.kind === "prompt") request.resolve(null);
    else request.resolve();
    onDone();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (request.kind === "confirm") request.resolve(true);
    else if (request.kind === "prompt") request.resolve(value);
    else request.resolve();
    onDone();
  };

  return (
    <Modal className="modal" labelledBy={titleId} onClose={cancel}>
      <form className="modal-body" onSubmit={submit}>
        <h2 id={titleId}>{request.options.title}</h2>
        {request.kind !== "prompt" && request.options.body && <p>{request.options.body}</p>}
        {request.kind === "prompt" && (
          <label className="field">
            <span>{request.options.label}</span>
            <input className="input" value={value} onChange={(event) => setValue(event.target.value)} data-autofocus />
          </label>
        )}
        <div className="modal-actions">
          {request.kind !== "notice" && (
            <button type="button" className="btn" onClick={cancel} data-autofocus={danger || undefined}>
              Cancel
            </button>
          )}
          <button
            type="submit"
            className={danger ? "btn btn--danger" : "btn btn--primary"}
            data-autofocus={request.kind === "notice" || (request.kind === "confirm" && !danger) || undefined}
          >
            {request.kind === "notice" ? "OK" : request.options.confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DialogHost() {
  const [queue, setQueue] = useState<Array<{ id: number; request: DialogRequest }>>([]);

  useEffect(() => {
    let nextId = 0;
    return registerDialogHost((request) => {
      const id = ++nextId;
      setQueue((current) => [...current, { id, request }]);
    });
  }, []);

  const current = queue[0];
  return current ? (
    <DialogForm key={current.id} request={current.request} onDone={() => setQueue((items) => items.slice(1))} />
  ) : null;
}
