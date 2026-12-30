import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  FileText,
  Globe,
  HardDrive,
  LoaderCircle,
  Paperclip,
  ScanText,
  Settings2,
} from "lucide-react";
import { generateWithProvider } from "../ai/aiRouter";
import { AnswerText } from "./AnswerText";
import type { AIProvider } from "../storage/db";
import { ingestFiles } from "../ingest/fileIngestor";
import { searchGoogleDrive, type GoogleDriveSearchResult } from "../google/googleDocsApi";
import { captureAndReadScreen } from "../agent/screenReader";
import { readCurrentPage } from "../agent/webAgent";
import { getGoogleSearchEngineId, saveGoogleSearchConfig, type GoogleWebSearchResult } from "../google/googleSearch";

export interface AISearchSource {
  notebookName: string;
  subjectName: string;
  text: string;
}

interface AISearchWorkspaceProps {
  initialQuery: string;
  sources: AISearchSource[];
  providers: AIProvider[];
  selectedProviderId: number | null;
}

interface LocalMatch extends AISearchSource {
  excerpt: string;
  preview: string;
}

const EXAMPLE_QUESTIONS = [
  "How do I find the maximum and minimum of f(x) = x³ − 3x on [0, 2]?",
  "Why does a charged particle move in a circle in a uniform magnetic field?",
  "How should I structure a comentario de texto for Lengua?",
];

const ICON = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;

function queryTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 1);
}

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return <>{text}</>;
  const escaped = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // A capturing group makes split() keep the matches at the odd positions.
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="marked">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function findLocalMatches(sources: AISearchSource[], query: string): LocalMatch[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return [];

  return sources
    .map((source) => {
      const lowerText = source.text.toLowerCase();
      const score = terms.reduce((count, term) => count + (lowerText.includes(term) ? 1 : 0), 0);
      if (score === 0) return null;
      const firstIndex = lowerText.indexOf(terms.find((term) => lowerText.includes(term)) ?? "");
      return {
        ...source,
        score,
        excerpt: source.text.slice(Math.max(0, firstIndex - 100), firstIndex + 360).trim(),
        // Shown on screen: a shorter window than the one sent to the AI.
        preview: `${firstIndex > 80 ? "…" : ""}${source.text.slice(Math.max(0, firstIndex - 80), firstIndex + 220).trim()}${
          firstIndex + 220 < source.text.length ? "…" : ""
        }`,
      };
    })
    .filter((result): result is LocalMatch & { score: number } => result !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

export function AISearchWorkspace({ initialQuery, sources, providers, selectedProviderId }: AISearchWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryRef = useRef<HTMLTextAreaElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [answer, setAnswer] = useState("");
  const [attachedText, setAttachedText] = useState("");
  const [activePageText, setActivePageText] = useState("");
  const [driveResults, setDriveResults] = useState<GoogleDriveSearchResult[]>([]);
  const [webResults, setWebResults] = useState<GoogleWebSearchResult[]>([]);
  const [searchApiKey, setSearchApiKey] = useState("");
  const [searchEngineId, setSearchEngineId] = useState("");
  const [searchConfigStatus, setSearchConfigStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const provider = providers.find((item) => item.id === selectedProviderId) ?? null;
  const localMatches = useMemo(() => findLocalMatches(sources, query), [sources, query]);
  const terms = queryTerms(query);
  const hasQuery = query.trim().length > 0;

  const report = (message: string) => {
    setFailed(false);
    setStatus(message);
  };
  const fail = (message: string) => {
    setFailed(true);
    setStatus(message);
  };

  useEffect(() => {
    void getGoogleSearchEngineId()
      .then((engineId) => {
        if (engineId) {
          setSearchEngineId(engineId);
          setSearchConfigStatus("Saved Google Search settings are ready.");
        }
      })
      .catch((error: unknown) => {
        setSearchConfigStatus(error instanceof Error ? error.message : "Could not load Google Search settings.");
      });
  }, []);

  // Pick up a new hand-off query from the sidebar (adjust-during-render
  // pattern instead of an effect).
  const [lastInitialQuery, setLastInitialQuery] = useState(initialQuery);
  if (initialQuery !== lastInitialQuery) {
    setLastInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      setBusy(true);
      report("Reading your files...");
      const imported = await ingestFiles(Array.from(files));
      setAttachedText((current) => [current, imported.combinedText].filter(Boolean).join("\n\n"));
      report(
        imported.warnings.length
          ? `Added ${imported.items.length} files. Some files could not be read: ${imported.warnings.join("; ")}`
          : `Added ${imported.items.length} file(s) to this search.`,
      );
    } catch (error) {
      fail(`File import failed: ${error instanceof Error ? error.message : "Unknown file error"}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDriveSearch = async () => {
    if (!query.trim()) {
      fail("Enter a phrase to search in Google Drive.");
      return;
    }
    try {
      setBusy(true);
      setDriveResults([]);
      report("Requesting Google Drive access and searching matching files...");
      const results = await searchGoogleDrive(query);
      setDriveResults(results);
      report(
        results.length
          ? `Found ${results.length} Drive file(s). Only matching results are read for this search.`
          : "No matching Drive files found. Make sure the Google account has granted Drive access.",
      );
    } catch (error) {
      fail(`Google Drive search failed: ${error instanceof Error ? error.message : "Unknown Drive error"}`);
    } finally {
      setBusy(false);
    }
  };

  const handleReadPage = async () => {
    try {
      setBusy(true);
      report("Reading this page...");
      const page = await readCurrentPage();
      setActivePageText(`Page: ${page.title}\nURL: ${page.url}\n\n${page.text}`);
      report(`Read the current page (“${page.title}”). Its text goes with your next question.`);
    } catch (error) {
      fail(`Could not read this page: ${error instanceof Error ? error.message : "Unknown page error"}`);
    } finally {
      setBusy(false);
    }
  };

  const handleReadScreen = async () => {
    try {
      setBusy(true);
      report("Reading the text on your screen...");
      const result = await captureAndReadScreen();
      setActivePageText((current) => [current, `Screen OCR:\n${result.extractedText}`].filter(Boolean).join("\n\n"));
      report("Read the text on your screen. It goes with your next question.");
    } catch (error) {
      fail(`Screen OCR failed: ${error instanceof Error ? error.message : "Unknown OCR error"}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSearchConfig = async () => {
    try {
      await saveGoogleSearchConfig(searchApiKey, searchEngineId);
      setSearchApiKey("");
      setSearchConfigStatus("Search settings saved on this device.");
    } catch (error) {
      setSearchConfigStatus(error instanceof Error ? error.message : "Could not save Google Search settings.");
    }
  };

  const handleWebSearch = async () => {
    if (!query.trim()) {
      fail("Enter a phrase before searching the web.");
      return;
    }
    if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      fail("Background web search is available from the installed Chrome extension.");
      return;
    }
    try {
      setBusy(true);
      setWebResults([]);
      report("Searching the web in the extension background...");
      const response = (await chrome.runtime.sendMessage({
        type: "SEARCH_PUBLIC_WEB",
        payload: { query: query.trim() },
      })) as { ok: boolean; error?: string; results?: GoogleWebSearchResult[] };
      if (!response.ok) {
        throw new Error(response.error ?? "Google web search failed.");
      }
      setWebResults(response.results ?? []);
      report(
        response.results?.length
          ? `Found ${response.results.length} web result(s). Nothing was opened in a new tab.`
          : "No web results found.",
      );
    } catch (error) {
      fail(`Web search failed: ${error instanceof Error ? error.message : "Unknown search error"}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAskAI = async () => {
    const prompt = query.trim();
    if (!prompt) {
      fail("Type a question or search request first.");
      return;
    }
    if (!provider) {
      fail("Add an AI provider key first. Open AI key in the menu.");
      return;
    }

    const selectedLocalContext = localMatches
      .map((match) => `Notebook: ${match.notebookName} / ${match.subjectName}\n${match.excerpt}`)
      .join("\n\n");
    const selectedDriveContext = driveResults
      .map((result) => `Google Drive file: ${result.name}\n${result.text.slice(0, 5000)}`)
      .join("\n\n");
    const selectedWebContext = webResults
      .map((result) => `Web result: ${result.title}\nURL: ${result.link}\n${result.snippet}`)
      .join("\n\n");
    const context = [
      attachedText && `User-attached files:\n${attachedText.slice(0, 12000)}`,
      activePageText && `User-requested page/screen context:\n${activePageText.slice(0, 12000)}`,
      selectedLocalContext && `Matching notebook notes:\n${selectedLocalContext.slice(0, 10000)}`,
      selectedDriveContext && `Matching Google Drive files:\n${selectedDriveContext.slice(0, 10000)}`,
      selectedWebContext && `Google Search results:\n${selectedWebContext.slice(0, 10000)}`,
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    try {
      setBusy(true);
      report(`Asking ${provider.name}...`);
      const result = await generateWithProvider(
        provider,
        `Help the student solve or answer this request. If it is a math or science problem, show clear steps. If source material is provided, use it and distinguish evidence from your own explanation.\n\nRequest:\n${prompt}`,
        context,
      );
      setAnswer(result.text);
      setCopied(false);
      report(`${provider.name} answered.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown AI error";
      fail(
        message.startsWith("No available API key")
          ? `${provider.name} has no API key that can be used right now. Open AI key in the menu to add one, or wait a minute if you have asked a lot.`
          : `AI request failed: ${message}`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
    } catch {
      fail("Could not copy. Select the answer text and copy it by hand.");
    }
  };

  const sourceButtons = [
    { id: "files", text: "Add files", label: "Add files", Icon: Paperclip },
    { id: "drive", text: "Drive", label: "Search Google Drive", Icon: HardDrive },
    { id: "web", text: "Web", label: "Search the web", Icon: Globe },
    { id: "page", text: "This page", label: "Read this page", Icon: FileText },
    { id: "screen", text: "Screen", label: "Read the screen", Icon: ScanText },
  ] as const;

  const addSource = (id: (typeof sourceButtons)[number]["id"]) => {
    if (id === "files") fileInputRef.current?.click();
    else if (id === "drive") void handleDriveSearch();
    else if (id === "web") void handleWebSearch();
    else if (id === "page") void handleReadPage();
    else void handleReadScreen();
  };

  return (
    <section className="search-view">
      <h1 className="view-title">Ask or search</h1>

      <div className="composer sheet">
        <textarea
          ref={queryRef}
          className="composer-input"
          aria-label="Your question or search words"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ask a question or search your notes"
          rows={3}
        />
        <div className="composer-bar">
          <div className="composer-tools">
            {sourceButtons.map(({ id, text, label, Icon }) => (
              <button
                key={id}
                type="button"
                className="btn btn--quiet composer-tool"
                aria-label={label}
                title={label}
                disabled={busy}
                onClick={() => addSource(id)}
              >
                <Icon {...ICON} />
                <span>{text}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn--primary composer-ask"
            disabled={busy}
            onClick={() => void handleAskAI()}
          >
            <span>Ask {provider?.name ?? "AI"}</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.docx,.png,.jpg,.jpeg,.zip,.rar"
          hidden
          onChange={(event) => {
            void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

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

      {(attachedText || activePageText) && (
        <div className="context-list">
          <ul>
            {attachedText && (
              <li>
                <Paperclip {...ICON} />
                <span>Text from your files</span>
                <span className="context-size">{attachedText.length.toLocaleString("en-US")} characters</span>
              </li>
            )}
            {activePageText && (
              <li>
                <FileText {...ICON} />
                <span>Page and screen text</span>
                <span className="context-size">{activePageText.length.toLocaleString("en-US")} characters</span>
              </li>
            )}
          </ul>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => {
              setAttachedText("");
              setActivePageText("");
            }}
          >
            Clear
          </button>
        </div>
      )}

      {answer && (
        <article className="answer sheet">
          <header>
            <h2>Answer</h2>
            <button type="button" className="btn btn--quiet" onClick={() => void handleCopy()}>
              {copied ? <Check {...ICON} /> : <Copy {...ICON} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </header>
          <AnswerText text={answer} />
        </article>
      )}

      {!hasQuery && !answer && driveResults.length === 0 && webResults.length === 0 && (
        <div className="results">
          <h2>Try asking</h2>
          <ul>
            {EXAMPLE_QUESTIONS.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  className="example-row"
                  onClick={() => {
                    setQuery(example);
                    queryRef.current?.focus();
                  }}
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasQuery && (
        <div className="results">
          <h2>
            In your notes <span>{localMatches.length}</span>
          </h2>
          {localMatches.length ? (
            <ul>
              {localMatches.map((match) => (
                <li key={`${match.notebookName}-${match.subjectName}`}>
                  <h3>
                    {match.subjectName} <span>in {match.notebookName}</span>
                  </h3>
                  <p>
                    <Highlighted text={match.preview} terms={terms} />
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="results-empty">
              Nothing in your notes matches. You can still ask, or search Drive or the web.
            </p>
          )}
        </div>
      )}

      {driveResults.length > 0 && (
        <div className="results">
          <h2>
            Google Drive <span>{driveResults.length}</span>
          </h2>
          <ul>
            {driveResults.map((result) => (
              <li key={result.id}>
                <h3>
                  {result.url ? (
                    <a href={result.url} target="_blank" rel="noreferrer">
                      {result.name}
                    </a>
                  ) : (
                    result.name
                  )}
                </h3>
                <p>{result.text.replace(/^Source: .*\n/, "").slice(0, 280) || "No preview for this type of file."}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {webResults.length > 0 && (
        <div className="results">
          <h2>
            Web <span>{webResults.length}</span>
          </h2>
          <ul>
            {webResults.map((result) => (
              <li key={result.link}>
                <h3>
                  <a href={result.link} target="_blank" rel="noreferrer">
                    {result.title}
                  </a>
                </h3>
                <p>{result.snippet}</p>
                <span className="result-url">{result.link}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="view-footer">
        <details className="disclosure">
          <summary>
            <Settings2 {...ICON} />
            Set up web search
            <ChevronDown {...ICON} />
          </summary>
          <div className="form-stack">
            <p>
              Web search needs a Google Programmable Search API key and a Search Engine ID. The key is encrypted in this
              browser. Google receives what you search for.
            </p>
            <label className="field">
              <span>Custom Search API key</span>
              <input
                className="input"
                type="password"
                value={searchApiKey}
                onChange={(event) => setSearchApiKey(event.target.value)}
                autoComplete="off"
              />
            </label>
            <label className="field">
              <span>Search Engine ID (cx)</span>
              <input
                className="input"
                type="text"
                value={searchEngineId}
                onChange={(event) => setSearchEngineId(event.target.value)}
                autoComplete="off"
              />
            </label>
            <button type="button" className="btn" onClick={() => void handleSaveSearchConfig()}>
              Save search settings
            </button>
            <p className="field-hint" role="status">
              {searchConfigStatus}
            </p>
          </div>
        </details>
        <p className="view-note">
          AI answers can be wrong, so check them against your notes or textbook. Google Drive asks for access the first
          time you search it.
        </p>
      </div>
    </section>
  );
}
