import { useMemo, useState } from "react";
import { AISearchWorkspace } from "./components/AISearchWorkspace";
import { HelpTab } from "./components/HelpTab";
import { NotebookView } from "./components/NotebookView";
import { StudyOverview } from "./components/StudyOverview";
import { TabSettings } from "./components/TabSettings";
import { WorkspaceHeader } from "./components/WorkspaceHeader";
import { DialogHost } from "./components/shell/DialogHost";
import { Toast } from "./components/shell/Toast";
import { buildSearchSources } from "./hooks/searchSources";
import { useBackup } from "./hooks/useBackup";
import { useGlobalHotkeys } from "./hooks/useGlobalHotkeys";
import { useNotebooks, type SettingsPayload } from "./hooks/useNotebooks";
import { useProviders } from "./hooks/useProviders";
import { useScreenReader } from "./hooks/useScreenReader";
import { errorText, useStatus } from "./hooks/useStatus";
import { useSubjects } from "./hooks/useSubjects";
import { useSync } from "./hooks/useSync";
import { EMPTY_MODULE_CONTENT } from "./notebook/notebookOps";

export default function App() {
  const { status, report, reportError } = useStatus();
  const syncSnapshot = useSync();
  const { providers, selectedProviderId, setSelectedProviderId } = useProviders(reportError);
  const library = useNotebooks(reportError);
  const subjects = useSubjects(library, report, reportError);
  const { importInputRef, isBusy, exportBackup, chooseImportFile, importBackup } = useBackup(
    library.refresh,
    library.notes.flushSaves,
    library.notes.discardAllSaves,
    report,
    reportError,
  );
  const [searchQuery, setSearchQuery] = useState("");

  const { notebooks, activeNotebookId, activeView, settingsNotebook } = library;
  const { content } = library.notes;
  const searchSources = useMemo(() => buildSearchSources(notebooks, content), [notebooks, content]);

  useScreenReader(activeNotebookId, library.appendText, report, reportError);
  useGlobalHotkeys({
    openHelp: () => library.setActiveView("help"),
    newNotebook: () => void library.createNotebook(),
    exportData: () => void exportBackup(),
    importData: chooseImportFile,
    openTabSettings: () => activeNotebookId && library.openSettings(activeNotebookId),
  });

  const saveSettings = async (id: number, payload: SettingsPayload) => {
    try {
      await library.saveSettings(id, payload);
    } catch (error) {
      reportError(`Could not save notebook settings: ${errorText(error, "Database error")}`);
      throw error;
    }
  };

  const withActive = (action: (notebookId: number) => unknown) => {
    if (activeNotebookId) void action(activeNotebookId);
  };

  return (
    <div className="app">
      <WorkspaceHeader
        nav={{ activeView, onNavigate: library.setActiveView }}
        syncSnapshot={syncSnapshot}
        aiKey={{ providers, selectedProviderId, onProviderChange: setSelectedProviderId }}
        backup={{
          isBusy: isBusy,
          onExport: () => void exportBackup(),
          onImport: chooseImportFile,
        }}
        sidebar={{
          notebooks,
          activeNotebookId,
          activeModule: library.activeModule,
          markCurrent: activeView === "editor",
          expandedNotebookIds: library.expandedIds,
          onOpenNotebook: library.openNotebook,
          onToggleExpand: library.toggleExpand,
          onCreateNotebook: () => void library.createNotebook(),
          onOpenSettings: library.openSettings,
          onMoveNotebook: (id, direction) => void library.moveNotebook(id, direction),
          onDeleteNotebook: (id) => void library.deleteNotebook(id),
          onAddSubject: (id) => void subjects.add(id),
          onRenameSubject: (id, subject) => void subjects.rename(id, subject),
          onArchiveSubject: (id, subject) => void subjects.archive(id, subject),
          onRestoreSubject: (id, subject) => void subjects.restore(id, subject),
          onSearch: (query) => {
            setSearchQuery(query);
            library.setActiveView("search");
          },
        }}
      />

      <main className="workspace">
        {/* Keyed so each view starts scrolled to the top. */}
        <div className="workspace-scroll" key={activeView}>
          {activeView === "editor" ? (
            <NotebookView
              notebook={library.activeNotebook}
              content={(activeNotebookId && content[activeNotebookId]) || EMPTY_MODULE_CONTENT}
              activeModule={library.activeModule}
              onChange={library.changeText}
              onIngestText={(text) => library.appendText(text, "aiChat")}
              selectedProviderId={selectedProviderId}
              onProviderChange={setSelectedProviderId}
              onAddSubject={() => withActive(subjects.add)}
              onRenameSubject={(subject) => withActive((id) => subjects.rename(id, subject))}
              onArchiveSubject={(subject) => withActive((id) => subjects.archive(id, subject))}
              onRestoreSubject={(subject) => withActive((id) => subjects.restore(id, subject))}
              onDeleteArchivedSubject={(subject) => withActive((id) => subjects.deleteArchived(id, subject))}
            />
          ) : (
            <div className="view">
              {activeView === "search" && (
                <AISearchWorkspace
                  initialQuery={searchQuery}
                  sources={searchSources}
                  providers={providers}
                  selectedProviderId={selectedProviderId}
                />
              )}
              {activeView === "analytics" && (
                <StudyOverview
                  notebooks={notebooks}
                  content={content}
                  syncSnapshot={syncSnapshot}
                  onOpenNotebook={library.openNotebook}
                />
              )}
              {activeView === "help" && <HelpTab />}
            </div>
          )}
        </div>
        <Toast status={status} />
      </main>

      {settingsNotebook && (
        <TabSettings
          key={settingsNotebook.id}
          notebook={settingsNotebook}
          onClose={() => library.openSettings(null)}
          onSave={(payload) => saveSettings(settingsNotebook.id!, payload)}
        />
      )}
      <input ref={importInputRef} type="file" accept="application/json" onChange={importBackup} hidden />
      <DialogHost />
    </div>
  );
}
