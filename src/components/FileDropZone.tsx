import { useState } from "react";
import { FileUp } from "lucide-react";
import { ingestFiles } from "../ingest/fileIngestor";

interface FileDropZoneProps {
  onTextIngested: (text: string) => void;
}

export function FileDropZone({ onTextIngested }: FileDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState("Text from your files is added to this notebook.");
  const [busy, setBusy] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) {
      return;
    }

    try {
      setBusy(true);
      const files = Array.from(fileList);
      const summary = await ingestFiles(files);
      if (summary.combinedText.trim()) {
        onTextIngested(summary.combinedText);
      }

      if (summary.warnings.length > 0) {
        setStatus(`Imported with warnings: ${summary.warnings.join(". ")}`);
      } else {
        setStatus(`Imported ${summary.items.length} ${summary.items.length === 1 ? "file" : "files"}.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setStatus(`Import failed: ${message} Try another file.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="drop">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          void handleFiles(event.dataTransfer.files);
        }}
        className={isDragging ? "drop-target is-over" : "drop-target"}
      >
        <input
          type="file"
          multiple
          className="sr-only"
          onChange={(event) => {
            void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <FileUp size={18} strokeWidth={1.75} aria-hidden="true" />
        <span>Drop files or choose from your computer</span>
        <small>PDF, DOCX, TXT, MD, PNG, JPG, ZIP or RAR. Files are read on this device.</small>
      </label>
      <p className="panel-note" role="status">
        {busy ? "Reading files..." : status}
      </p>
    </section>
  );
}
