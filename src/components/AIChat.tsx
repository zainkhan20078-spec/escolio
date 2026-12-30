import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Check, ChevronDown, Copy, FileText, KeyRound, LoaderCircle, Plus } from "lucide-react";
import { confirmDialog } from "./ui/dialogs";
import { AnswerText } from "./AnswerText";
import { generateWithProvider, routeAIRequest } from "../ai/aiRouter";
import { executeBlueprintWrite, readDocumentStructure } from "../google/deepDocsExecutor";
import { runWebAgent, type AgentAction, type AgentMode } from "../agent/webAgent";
import type { AIProvider } from "../storage/db";
import { parseNaturalCommand } from "../ai/naturalCommandParser";
import {
  deleteApiKey,
  addCustomProvider,
  listKeysForProvider,
  listProviders,
  saveApiKey,
  type ProviderRegistry,
} from "../ai/keyPool";

interface AIChatProps {
  notebookContext: string;
  /** Answers and imported text kept with the notebook. */
  savedNotes: string;
  onSavedNotesChange: (text: string) => void;
  selectedProviderId: number | null;
  onProviderChange: (providerId: number) => void;
  onAppendToNotebook: (text: string) => void;
  registry?: ProviderRegistry;
}

const ICON = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;

/** What the agent is about to do, in words, for the approval dialog. */
function describeAction({ type, targetHint, value }: AgentAction): string {
  // The planner can leave its own quotation marks around a target.
  const target = targetHint ? `“${targetHint.replace(/^["']+|["']+$/g, "")}”` : "the page";
  if (type === "click") return `Click ${target}.`;
  if (type === "type") return `Type “${value ?? ""}” into ${target}.`;
  if (type === "scroll") return "Scroll the page.";
  if (type === "wait") return "Wait a moment for the page.";
  return "Wait for you to complete a CAPTCHA.";
}

export function AIChat({
  notebookContext,
  savedNotes,
  onSavedNotesChange,
  selectedProviderId,
  onProviderChange,
  onAppendToNotebook,
  registry,
}: AIChatProps) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<number | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [keyStatus, setKeyStatus] = useState("");
  const [agentStatus, setAgentStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const keyDetailsRef = useRef<HTMLDetailsElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [responseText, setResponseText] = useState("");
  const [routeMeta, setRouteMeta] = useState<{ route: string; tokens: number } | null>(null);
  const [providerKeyCount, setProviderKeyCount] = useState<Record<number, number>>({});
  const [headingsPreview, setHeadingsPreview] = useState<string[]>([]);
  const [agentMode, setAgentMode] = useState<AgentMode>("watch");
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentGoal, setAgentGoal] = useState("");
  const [customProviderName, setCustomProviderName] = useState("");
  const [customProviderBaseUrl, setCustomProviderBaseUrl] = useState("");
  const [customProviderModels, setCustomProviderModels] = useState("");
  const [isAddingProvider, setIsAddingProvider] = useState(false);

  const currentProviderId = selectedProviderId ?? activeProviderId;
  const selectedProvider = useMemo(
    () => providers.find((provider) => provider.id === currentProviderId) ?? null,
    [providers, currentProviderId],
  );

  const report = (message: string) => {
    setFailed(false);
    setStatus(message);
  };
  const fail = (message: string) => {
    setFailed(true);
    setStatus(message);
  };

  const refreshProviders = async () => {
    const loaded = await listProviders();
    setProviders(loaded);
    const counts: Record<number, number> = {};
    for (const provider of loaded) {
      if (!provider.id) {
        continue;
      }
      counts[provider.id] = (await listKeysForProvider(provider.id)).length;
    }
    setProviderKeyCount(counts);
  };

  useEffect(() => {
    // Initial load + subscription; setState happens in async continuations.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshProviders();
    const refreshOnProviderChange = () => void refreshProviders();
    window.addEventListener("ai-providers-updated", refreshOnProviderChange);
    return () => window.removeEventListener("ai-providers-updated", refreshOnProviderChange);
  }, []);

  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.runtime?.onMessage) {
      return;
    }

    const listener = (message: unknown) => {
      if (!message || typeof message !== "object" || !("type" in message)) {
        return;
      }

      const typed = message as { type: string; payload?: { message?: string } };
      if (typed.type === "CAPTCHA_MANUAL_REQUIRED") {
        fail(typed.payload?.message ?? "There is a CAPTCHA on the page. Complete it there yourself.");
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => {
      chrome.runtime.onMessage.removeListener(listener);
    };
  }, []);

  const handleSaveKey = async () => {
    if (!currentProviderId || !keyInput.trim()) {
      setKeyStatus("Choose a provider and paste a key.");
      return;
    }

    await saveApiKey({ providerId: currentProviderId, key: keyInput.trim() });
    setKeyInput("");
    setKeyStatus("Key saved. It is encrypted on this device.");
    await refreshProviders();
    window.dispatchEvent(new Event("ai-providers-updated"));
  };

  const handleDeleteNewestKey = async () => {
    if (!currentProviderId) {
      return;
    }

    const keys = await listKeysForProvider(currentProviderId);
    const newest = [...keys].sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
    if (!newest?.id) {
      setKeyStatus("This provider has no key to remove.");
      return;
    }

    await deleteApiKey(newest.id);
    setKeyStatus("Removed the newest key.");
    await refreshProviders();
    window.dispatchEvent(new Event("ai-providers-updated"));
  };

  const handleAddProvider = async () => {
    try {
      const providerId = await addCustomProvider({
        name: customProviderName,
        baseUrl: customProviderBaseUrl,
        models: customProviderModels.split(","),
      });
      setCustomProviderName("");
      setCustomProviderBaseUrl("");
      setCustomProviderModels("");
      await refreshProviders();
      onProviderChange(providerId);
      window.dispatchEvent(new Event("ai-providers-updated"));
      setKeyStatus("");
      report("Provider added. Add its API key to use it.");
    } catch (error) {
      fail(error instanceof Error ? error.message : "Unable to add custom provider.");
    } finally {
      setIsAddingProvider(false);
    }
  };

  const handleSendToSelectedProvider = async () => {
    if (!prompt.trim()) {
      fail("Write a question first.");
      return;
    }
    if (!selectedProvider) {
      fail("Choose or add an AI provider first.");
      return;
    }

    try {
      setBusy(true);
      report(`Asking ${selectedProvider.name}...`);
      const result = await generateWithProvider(selectedProvider, prompt, notebookContext);
      setResponseText(result.text);
      setRouteMeta({ route: result.routeTaken, tokens: result.tokensUsed });
      onAppendToNotebook(result.text);
      setCopied(false);
      report(`${selectedProvider.name} answered. The answer was added to Saved notes.`);
      setPrompt("");
    } catch (error) {
      fail(`Request failed: ${error instanceof Error ? error.message : "Unknown provider error"}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSend = async () => {
    if (!prompt.trim()) {
      fail("Write a question first.");
      return;
    }

    try {
      setBusy(true);
      const parsed = parseNaturalCommand(prompt);
      report("Asking, then writing to Google Docs...");

      const result = await routeAIRequest(
        {
          prompt: parsed.cleanedInstruction,
          notebookContext,
        },
        registry,
      );

      setResponseText(result.text);
      setRouteMeta({ route: result.routeTaken, tokens: result.tokensUsed });
      onAppendToNotebook(result.text);

      const execution = await executeBlueprintWrite({
        blueprint: parsed.blueprint,
        text: result.text,
      });

      setCopied(false);
      report(
        `Answer generated. Docs action ${parsed.blueprint.action} applied to ${parsed.blueprint.targetName}${
          execution.appliedHeading ? ` under section ${execution.appliedHeading}` : ""
        }.`,
      );
      setPrompt("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown routing error";
      fail(`AI routing failed: ${message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleReadStructure = async () => {
    try {
      const parsed = parseNaturalCommand(prompt || "append to current notebook doc");
      const structure = await readDocumentStructure(parsed.blueprint.targetName);
      setHeadingsPreview(structure.headings.map((heading) => `${heading.level}: ${heading.text}`));
      report(`Loaded ${structure.headings.length} headings from ${parsed.blueprint.targetName}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Structure read failed";
      fail(`Could not read the headings: ${message}`);
    }
  };

  const handleRunAgent = async () => {
    if (!agentGoal.trim()) {
      setAgentStatus("Write a goal first.");
      return;
    }

    try {
      setAgentBusy(true);
      await runWebAgent({
        goal: agentGoal,
        mode: agentMode,
        onStatus: setAgentStatus,
        requestPermission: (action: AgentAction) =>
          confirmDialog({
            title: "Allow this action on the page?",
            body: describeAction(action),
            confirmLabel: "Allow",
            tone: action.destructive ? "danger" : "default",
          }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Agent failed";
      setAgentStatus(`The agent stopped: ${message}`);
    } finally {
      setAgentBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(responseText);
      setCopied(true);
    } catch {
      fail("Could not copy. Select the answer text and copy it by hand.");
    }
  };

  const openKeySettings = () => {
    if (keyDetailsRef.current) keyDetailsRef.current.open = true;
    keyInputRef.current?.focus();
  };

  const needsKey = selectedProvider?.id !== undefined && providerKeyCount[selectedProvider.id] === 0;
  const savedKeys = selectedProvider?.id ? (providerKeyCount[selectedProvider.id] ?? 0) : 0;

  return (
    <section className="ai-chat">
      <div className="composer sheet">
        <textarea
          className="composer-input"
          aria-label="Your question"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask about these notes"
          rows={3}
        />
        <div className="composer-bar">
          <p className="composer-hint">Answers are added to Saved notes.</p>
          <button
            type="button"
            className="btn btn--primary composer-ask"
            disabled={busy}
            onClick={() => void handleSendToSelectedProvider()}
          >
            <span>{busy ? "Asking..." : `Ask ${selectedProvider?.name ?? "AI"}`}</span>
          </button>
        </div>
      </div>

      {needsKey && (
        <p className="key-prompt">
          Add a key to start asking {selectedProvider?.name}.
          <button type="button" className="btn" onClick={openKeySettings}>
            Add key
          </button>
        </p>
      )}

      <div role="status">
        {status && !failed && (
          <p className="view-status">
            {busy && <LoaderCircle {...ICON} className="spin" />}
            {status}
          </p>
        )}
      </div>
      {status && failed && (
        <p className="notice view-status" role="alert">
          {status}
        </p>
      )}

      {responseText && (
        <article className="answer sheet">
          <header>
            <h2>Answer</h2>
            <button type="button" className="btn btn--quiet" onClick={() => void handleCopy()}>
              {copied ? <Check {...ICON} /> : <Copy {...ICON} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </header>
          <AnswerText text={responseText} />
          {routeMeta && (
            <p className="field-hint">
              Answered by {routeMeta.route.replace(/^direct:/, "").replace(":", ", ")}, about {routeMeta.tokens} tokens.
            </p>
          )}
        </article>
      )}

      <div className="saved-notes">
        <h2 id="saved-notes-title">Saved notes</h2>
        <textarea
          className="saved-notes-text sheet"
          aria-labelledby="saved-notes-title"
          value={savedNotes}
          onChange={(event) => onSavedNotesChange(event.target.value)}
          placeholder="Answers and imported text are kept here. You can edit them."
          rows={3}
        />
      </div>

      <div className="view-footer">
        <details className="disclosure" ref={keyDetailsRef}>
          <summary>
            <KeyRound {...ICON} />
            Provider and API key
            <ChevronDown {...ICON} />
          </summary>
          <div className="form-stack">
            <label className="field">
              <span>Provider</span>
              <select
                className="input"
                value={currentProviderId ?? ""}
                onChange={(event) => {
                  const nextId = Number(event.target.value);
                  setActiveProviderId(nextId);
                  setKeyStatus("");
                  onProviderChange(nextId);
                }}
              >
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                  </option>
                ))}
              </select>
              <span className="field-hint">Saved keys: {savedKeys}</span>
            </label>
            <label className="field">
              <span>API key</span>
              <input
                ref={keyInputRef}
                className="input"
                type="password"
                value={keyInput}
                onChange={(event) => setKeyInput(event.target.value)}
                placeholder="Paste your key"
                autoComplete="off"
              />
            </label>
            <div className="button-row">
              <button type="button" className="btn" onClick={() => void handleSaveKey()}>
                Save key
              </button>
              <button type="button" className="btn btn--danger" onClick={() => void handleDeleteNewestKey()}>
                Remove newest key
              </button>
            </div>
            <p className="field-hint" role="status">
              {keyStatus}
            </p>
            <p className="field-hint">
              Keys are encrypted and stored in this browser. Questions go straight to the provider you choose.
            </p>
          </div>
        </details>

        <details className="disclosure">
          <summary>
            <Plus {...ICON} />
            Add another provider
            <ChevronDown {...ICON} />
          </summary>
          <div className="form-stack">
            <p>
              Works with AI text services that use the OpenAI chat format. Copy the base address (it often ends in /v1)
              and the model names from the provider.
            </p>
            <label className="field">
              <span>Provider name</span>
              <input
                className="input"
                value={customProviderName}
                onChange={(event) => setCustomProviderName(event.target.value)}
                placeholder="My AI provider"
              />
            </label>
            <label className="field">
              <span>API base URL</span>
              <input
                className="input"
                type="url"
                value={customProviderBaseUrl}
                onChange={(event) => setCustomProviderBaseUrl(event.target.value)}
                placeholder="https://api.example.com/v1"
              />
            </label>
            <label className="field">
              <span>Model names, separated by commas</span>
              <input
                className="input"
                value={customProviderModels}
                onChange={(event) => setCustomProviderModels(event.target.value)}
                placeholder="model-name, another-model"
              />
            </label>
            <button
              type="button"
              className="btn"
              disabled={isAddingProvider}
              onClick={() => {
                setIsAddingProvider(true);
                void handleAddProvider();
              }}
            >
              Add provider
            </button>
          </div>
        </details>

        <details className="disclosure">
          <summary>
            <FileText {...ICON} />
            Google Docs commands
            <ChevronDown {...ICON} />
          </summary>
          <div className="form-stack">
            <p>
              Use the question box to say where the answer should go, for example: add this to the Thermodynamics
              section. This needs a key for Gemini, Groq or OpenRouter.
            </p>
            <div className="button-row">
              <button type="button" className="btn" disabled={busy} onClick={() => void handleSend()}>
                Ask and write to Docs
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => void handleReadStructure()}>
                Show headings
              </button>
            </div>
            {headingsPreview.length > 0 && <p className="headings-preview">{headingsPreview.join("\n")}</p>}
          </div>
        </details>

        <details className="disclosure">
          <summary>
            <Bot {...ICON} />
            Browser agent
            <ChevronDown {...ICON} />
          </summary>
          <div className="form-stack">
            <p>
              The agent clicks and types on the page in your current tab.{" "}
              {agentMode === "watch"
                ? "In watch mode it asks you before each action."
                : "In auto mode it only asks before actions that look destructive, such as deleting or buying."}
            </p>
            <label className="field">
              <span>Mode</span>
              <select
                className="input"
                value={agentMode}
                onChange={(event) => setAgentMode(event.target.value as AgentMode)}
              >
                <option value="watch">Watch mode (default)</option>
                <option value="auto">Auto mode</option>
              </select>
            </label>
            <label className="field">
              <span>Goal</span>
              <textarea
                className="input"
                value={agentGoal}
                onChange={(event) => setAgentGoal(event.target.value)}
                placeholder="Open the first result for thermodynamics notes"
              />
            </label>
            <button type="button" className="btn" disabled={agentBusy} onClick={() => void handleRunAgent()}>
              {agentBusy ? "Running..." : "Run agent"}
            </button>
            <p className="field-hint" role="status">
              {agentStatus}
            </p>
          </div>
        </details>
      </div>
    </section>
  );
}
