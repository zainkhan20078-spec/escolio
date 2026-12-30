import { useId, useState, type FormEvent } from "react";
import { saveApiKey } from "../../ai/keyPool";
import type { AIProvider } from "../../storage/db";

export interface AiKeyProps {
  providers: AIProvider[];
  selectedProviderId: number | null;
  onProviderChange: (providerId: number) => void;
}

export function AiKeyForm({ providers, selectedProviderId, onProviderChange }: AiKeyProps) {
  const id = useId();
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedProviderId || !key.trim()) {
      setMessage("Choose a provider and enter its API key.");
      return;
    }
    try {
      await saveApiKey({ providerId: selectedProviderId, key });
      setKey("");
      setMessage("API key saved securely in this browser.");
      window.dispatchEvent(new Event("ai-providers-updated"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save API key.");
    }
  };

  return (
    <form className="key-form" onSubmit={(event) => void submit(event)}>
      <label className="field" htmlFor={`${id}-provider`}>
        <span>Provider</span>
        <select
          id={`${id}-provider`}
          className="input"
          value={selectedProviderId ?? ""}
          onChange={(event) => onProviderChange(Number(event.target.value))}
        >
          {providers.map((provider) => (
            <option key={provider.id} value={provider.id}>
              {provider.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field" htmlFor={`${id}-key`}>
        <span>API key</span>
        <input
          id={`${id}-key`}
          className="input"
          type="password"
          value={key}
          onChange={(event) => setKey(event.target.value)}
          placeholder="Paste your key"
          autoComplete="off"
        />
      </label>
      <button type="submit" className="btn btn--primary">
        Save key
      </button>
      <p className="field-hint" role="status">
        {message}
      </p>
    </form>
  );
}
