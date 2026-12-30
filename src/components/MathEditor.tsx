import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Eye, SquareSigma, Pencil, Redo2, Undo2 } from "lucide-react";
import {
  createEquationBlock,
  createTextBlock,
  getOrderedSlots,
  getPrimarySlotId,
  removeBlock,
  removeNode,
  replaceNodeWith,
  setSlotText,
  updateTextBlock,
  type EquationBlock,
  type MathBlock,
  type MathEditorMode,
  type MathNode,
} from "./MathAST";
import { renderMathNodeAsText } from "../google/astToDocs";
import { applyTextMacroOnSpace, resolveMathMacro } from "./MacroEngine";
import { ManualToolbar, type ManualAction } from "./ManualToolbar";
import {
  BASE_MATH_ACTIONS,
  createNodeForActionId,
  createTemplateBlocks,
  getTokenForActionId,
  MATH_TEMPLATES,
  PHYSICS_ACTIONS,
  PHYSICS_TEMPLATES,
} from "./mathEditorTemplates";
import {
  insertBlockAfter,
  insertTextAtEditableCursor,
  placeCaretAtEnd,
  setCaretOffsetInElement,
} from "./mathEditorDom";
import { EquationBlockView } from "./editor/EquationBlockView";
import type { SlotBinding } from "./editor/EquationNode";
import { TemplatePanel } from "./editor/TemplatePanel";
import { useMathDocument } from "./editor/useMathDocument";
import { getAdjacentSlot, getClosestSlot, isCaretAtEdge } from "./editor/slotNavigation";

export interface EditorHeaderParts {
  /** Undo, redo, templates and preview buttons. */
  actions: ReactNode;
  copyAll: () => void;
}

interface MathEditorProps {
  value: string;
  mode?: MathEditorMode;
  onChange: (nextSerializedValue: string) => void;
  renderHeader?: (parts: EditorHeaderParts) => ReactNode;
  /** Rendered under the page, inside the scrolling desk. */
  footer?: ReactNode;
}

export interface MathEditorHandle {
  insertTokenAtCursor: (token: string) => void;
}

type PendingFocus = { type: "slot"; slotId: string } | { type: "text"; blockId: string } | null;

type ActiveEditorState =
  | { type: "slot"; blockId: string; nodeId: string; slotKey: string; slotId: string }
  | { type: "text"; blockId: string }
  | null;

export const MathEditor = forwardRef<MathEditorHandle, MathEditorProps>(function MathEditor(
  { value, mode = "math", onChange, renderHeader, footer },
  ref,
) {
  const { document: documentState, canUndo, canRedo, edit, undo, redo } = useMathDocument(value, onChange);
  const [previewMode, setPreviewMode] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");

  const slotRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const textRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const pendingFocusRef = useRef<PendingFocus>(null);
  const activeEditorRef = useRef<ActiveEditorState>(null);

  const toolbarActions: ManualAction[] = mode === "physics" ? PHYSICS_ACTIONS : BASE_MATH_ACTIONS;
  const templates = mode === "physics" ? PHYSICS_TEMPLATES : MATH_TEMPLATES;

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) {
      return;
    }

    if (pending.type === "slot") {
      const target = slotRefs.current[pending.slotId];
      if (target) {
        target.focus();
        placeCaretAtEnd(target);
      }
    }

    if (pending.type === "text") {
      const target = textRefs.current[pending.blockId];
      if (target) {
        target.focus();
        const cursor = target.value.length;
        target.setSelectionRange(cursor, cursor);
      }
    }

    pendingFocusRef.current = null;
  }, [documentState]);

  useEffect(() => {
    if (!copyStatus) return;
    const timer = window.setTimeout(() => setCopyStatus(""), 3000);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  const insertAtActiveCursor = (token: string) => {
    const activeEditor = activeEditorRef.current;
    if (!activeEditor) {
      return;
    }

    if (activeEditor.type === "text") {
      const textarea = textRefs.current[activeEditor.blockId];
      if (!textarea) {
        return;
      }

      const start = textarea.selectionStart ?? textarea.value.length;
      const end = textarea.selectionEnd ?? textarea.value.length;
      const nextText = `${textarea.value.slice(0, start)}${token}${textarea.value.slice(end)}`;
      const nextCursor = start + token.length;

      edit((current) => updateTextBlock(current, activeEditor.blockId, nextText));
      window.requestAnimationFrame(() => {
        const target = textRefs.current[activeEditor.blockId];
        if (!target) {
          return;
        }
        target.focus();
        target.setSelectionRange(nextCursor, nextCursor);
      });
      return;
    }

    const slotElement = slotRefs.current[activeEditor.slotId];
    if (!slotElement) {
      return;
    }

    const { nextText, nextCaret } = insertTextAtEditableCursor(slotElement, token);
    edit((current) => setSlotText(current, activeEditor.blockId, activeEditor.nodeId, activeEditor.slotKey, nextText));

    window.requestAnimationFrame(() => {
      const target = slotRefs.current[activeEditor.slotId];
      if (!target) {
        return;
      }
      target.focus();
      setCaretOffsetInElement(target, nextCaret);
    });
  };

  useImperativeHandle(ref, () => ({
    insertTokenAtCursor: insertAtActiveCursor,
  }));

  const focusSlot = (element: HTMLElement) => {
    element.focus();
    placeCaretAtEnd(element);
  };

  const addTextAfter = (blockId: string) => {
    const textBlock = createTextBlock("");
    pendingFocusRef.current = { type: "text", blockId: textBlock.id };
    edit((current) => ({ ...current, blocks: insertBlockAfter(current.blocks, blockId, textBlock) }));
  };

  const handleTextBlockKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>, block: MathBlock) => {
    if (block.type !== "text") {
      return;
    }

    if (mode === "physics" && event.key === " ") {
      const target = event.currentTarget;
      const result = applyTextMacroOnSpace({
        mode: "physics",
        text: target.value,
        caretIndex: target.selectionStart ?? target.value.length,
      });
      if (result.applied) {
        event.preventDefault();
        edit((current) => updateTextBlock(current, block.id, result.nextText));
        window.requestAnimationFrame(() => {
          const freshTarget = textRefs.current[block.id];
          freshTarget?.focus();
          freshTarget?.setSelectionRange(result.nextCaret, result.nextCaret);
        });
        return;
      }
    }

    if (event.ctrlKey && (event.key === "m" || event.key === "M")) {
      event.preventDefault();
      const equationBlock = createEquationBlock();
      pendingFocusRef.current = { type: "slot", slotId: getPrimarySlotId(equationBlock.nodes[0]) };
      edit((current) => ({ ...current, blocks: insertBlockAfter(current.blocks, block.id, equationBlock) }));
    }
  };

  const handleSlotMacro = (
    blockId: string,
    node: MathNode,
    slotKey: string,
    event: React.KeyboardEvent<HTMLSpanElement>,
  ): boolean => {
    if (event.key !== " " || node.type !== "atom" || slotKey !== "value") {
      return false;
    }

    const macroNode = resolveMathMacro(node.value.text.trim(), mode);
    if (macroNode?.type === "limit") macroNode.approach.text = "x→0";
    if (!macroNode) {
      return false;
    }

    event.preventDefault();
    pendingFocusRef.current = { type: "slot", slotId: getPrimarySlotId(macroNode) };
    edit((current) => replaceNodeWith(current, blockId, node.id, macroNode));
    return true;
  };

  const handleSlotKeyDown = (
    event: KeyboardEvent<HTMLSpanElement>,
    blockId: string,
    node: MathNode,
    slotKey: string,
  ) => {
    if (handleSlotMacro(blockId, node, slotKey, event)) {
      return;
    }

    const current = event.currentTarget;

    if (event.key === "Tab") {
      // At the first or last field Tab leaves the equation, so keyboard users are never trapped.
      const target = getAdjacentSlot(current, event.shiftKey ? -1 : 1);
      if (target) {
        event.preventDefault();
        focusSlot(target);
      }
      return;
    }

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const target = getClosestSlot(current, event.key === "ArrowUp" ? "up" : "down");
      if (target) {
        event.preventDefault();
        focusSlot(target);
      }
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const forward = event.key === "ArrowRight";
      if (!isCaretAtEdge(current, forward ? "end" : "start")) return;
      const target = getAdjacentSlot(current, forward ? 1 : -1);
      if (target) {
        event.preventDefault();
        focusSlot(target);
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const target = event.shiftKey ? null : getAdjacentSlot(current, 1);
      if (target) {
        focusSlot(target);
        return;
      }
      addTextAfter(blockId);
    }
  };

  const insertMathNode = (node: MathNode) => {
    const active = activeEditorRef.current;
    let insertedNode = node;
    if (active?.type === "slot") {
      const equation = documentState.blocks.find((block) => block.id === active.blockId);
      const activeNode =
        equation?.type === "equation" ? equation.nodes.find((item) => item.id === active.nodeId) : undefined;
      if (activeNode?.type === "atom" && active.slotKey === "value") {
        const existingText = activeNode.value.text;
        if (node.type === "fraction") insertedNode = { ...node, numerator: { ...node.numerator, text: existingText } };
        else if (node.type === "derivative")
          insertedNode = { ...node, expression: { ...node.expression, text: existingText } };
        else if (node.type === "vector") insertedNode = { ...node, symbol: { ...node.symbol, text: existingText } };
        else if (node.type === "limit")
          insertedNode = { ...node, expression: { ...node.expression, text: existingText } };
        else if (node.type === "integral")
          insertedNode = { ...node, integrand: { ...node.integrand, text: existingText } };
        else if (node.type === "power" || node.type === "subscript")
          insertedNode = { ...node, base: { ...node.base, text: existingText } };
        else if (node.type === "root") insertedNode = { ...node, radicand: { ...node.radicand, text: existingText } };
        else if (node.type === "group")
          insertedNode = { ...node, expression: { ...node.expression, text: existingText } };
      }
    }
    setPreviewMode(false);
    pendingFocusRef.current = { type: "slot", slotId: getPrimarySlotId(insertedNode) };
    edit((current) => {
      if (active?.type === "slot") {
        const equation = current.blocks.find((block) => block.id === active.blockId);
        if (equation?.type === "equation") {
          const activeNode = equation.nodes.find((item) => item.id === active.nodeId);
          if (activeNode?.type === "atom" && active.slotKey === "value") {
            return replaceNodeWith(current, active.blockId, active.nodeId, insertedNode);
          }
          return {
            ...current,
            blocks: current.blocks.map((blockItem) => {
              if (blockItem.id !== active.blockId || blockItem.type !== "equation") return blockItem;
              const nodes = [...blockItem.nodes];
              const index = nodes.findIndex((item) => item.id === active.nodeId);
              nodes.splice(index < 0 ? nodes.length : index + 1, 0, insertedNode);
              return { ...blockItem, nodes };
            }),
          };
        }
      }
      const equationBlock = createEquationBlock([insertedNode]);
      if (active?.type === "text") {
        return { ...current, blocks: insertBlockAfter(current.blocks, active.blockId, equationBlock) };
      }
      return { ...current, blocks: [...current.blocks, equationBlock] };
    });
  };

  const insertTemplate = (templateId: string) => {
    const active = activeEditorRef.current;
    const blocks = createTemplateBlocks(templateId);
    if (blocks.length === 0) return;
    setTemplatesOpen(false);
    setPreviewMode(false);
    const firstSlot = getOrderedSlots(blocks[0])[0];
    pendingFocusRef.current = firstSlot ? { type: "slot", slotId: firstSlot.slotId } : null;
    edit((current) => {
      const activeBlockId = active?.blockId;
      const blockIndex = activeBlockId ? current.blocks.findIndex((block) => block.id === activeBlockId) : -1;
      const nextBlocks = [...current.blocks];
      nextBlocks.splice(blockIndex >= 0 ? blockIndex + 1 : nextBlocks.length, 0, ...blocks);
      return { ...current, blocks: nextBlocks };
    });
  };

  const writeClipboard = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(done);
    } catch (error) {
      setCopyStatus(`Could not copy: ${error instanceof Error ? error.message : "Clipboard access unavailable."}`);
    }
  };

  const copyEquation = (block: EquationBlock) =>
    void writeClipboard(block.nodes.map(renderMathNodeAsText).join(""), "Equation copied.");

  const copyAllContent = () => {
    const text = documentState.blocks
      .map((block) => (block.type === "text" ? block.text : block.nodes.map(renderMathNodeAsText).join("")))
      .filter(Boolean)
      .join("\n");
    if (!text) {
      setCopyStatus("There is nothing to copy yet.");
      return;
    }
    void writeClipboard(text, "All notes and equations copied.");
  };

  const bindSlots = (block: EquationBlock): SlotBinding => ({
    register: (slotId, element) => {
      slotRefs.current[slotId] = element;
    },
    onText: (node, slotKey, text) => edit((current) => setSlotText(current, block.id, node.id, slotKey, text)),
    onFocus: (node, slotKey, slotId) => {
      activeEditorRef.current = { type: "slot", blockId: block.id, nodeId: node.id, slotKey, slotId };
    },
    onKeyDown: (event, node, slotKey) => handleSlotKeyDown(event, block.id, node, slotKey),
  });

  /** A press on the blank part of the sheet puts the caret on the last line. */
  const handlePageMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (previewMode || event.target !== event.currentTarget) return;
    event.preventDefault();
    const last = documentState.blocks[documentState.blocks.length - 1];
    if (!last) return;
    if (last.type === "text") {
      textRefs.current[last.id]?.focus();
    } else {
      addTextAfter(last.id);
    }
  };

  const isBlank = documentState.blocks.length === 1 && documentState.blocks[0].type === "text";
  const templatesTitle = mode === "physics" ? "Physics templates" : "Math templates";

  const actions = (
    <>
      <button
        type="button"
        className="btn btn--icon btn--quiet"
        onClick={undo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="btn btn--icon btn--quiet"
        onClick={redo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
      >
        <Redo2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="btn btn--quiet nb-templates-toggle"
        disabled={previewMode}
        onClick={() => setTemplatesOpen((open) => !open)}
        aria-expanded={templatesOpen}
        aria-label="Templates"
        title={templatesTitle}
      >
        <SquareSigma size={18} strokeWidth={1.75} aria-hidden="true" />
        <span className="nb-label">Templates</span>
      </button>
      <button
        type="button"
        className="btn nb-preview-toggle"
        onClick={() => setPreviewMode((current) => !current)}
        aria-label={previewMode ? "Edit" : "Preview"}
        title={previewMode ? "Back to editing" : "Preview the finished page"}
      >
        {previewMode ? (
          <Pencil size={18} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
        )}
        <span className="nb-label">{previewMode ? "Edit" : "Preview"}</span>
      </button>
    </>
  );

  return (
    <div
      className={previewMode ? "nb-editor is-preview" : "nb-editor"}
      onKeyDownCapture={(event) => {
        if (!(event.ctrlKey || event.metaKey)) return;
        // Leave the template search field its own undo.
        if (event.target instanceof HTMLInputElement) return;
        const key = event.key.toLowerCase();
        if (key === "z") {
          event.preventDefault();
          if (event.shiftKey) redo();
          else undo();
        } else if (key === "y") {
          event.preventDefault();
          redo();
        }
      }}
    >
      <div className="nb-main">
        {renderHeader?.({ actions, copyAll: copyAllContent })}
        <div className="nb-strip" inert={previewMode}>
          <ManualToolbar
            title={mode === "physics" ? "Physics symbols and structures" : "Math structures"}
            actions={toolbarActions}
            onAction={(action) => {
              const token = getTokenForActionId(action.id);
              if (token) {
                insertAtActiveCursor(token);
                return;
              }
              const node = createNodeForActionId(action.id);
              if (node) insertMathNode(node);
            }}
          />
        </div>
        <div className="nb-desk">
          <div className="page" onMouseDown={handlePageMouseDown}>
            {documentState.blocks.map((block, index) => {
              if (block.type === "text") {
                if (previewMode)
                  return (
                    <div key={block.id} className="page-line">
                      {/* The trailing space keeps a final empty line, as the textarea does. */}
                      <p className="page-text">{`${block.text}\u200b`}</p>
                    </div>
                  );
                return (
                  <div key={block.id} className="page-line">
                    <textarea
                      ref={(element) => {
                        textRefs.current[block.id] = element;
                      }}
                      value={block.text}
                      onChange={(event) => edit((current) => updateTextBlock(current, block.id, event.target.value))}
                      onFocus={() => {
                        activeEditorRef.current = { type: "text", blockId: block.id };
                      }}
                      onKeyDown={(event) => handleTextBlockKeyDown(event, block)}
                      aria-label={`Note ${index + 1}`}
                      placeholder={isBlank ? "Write your notes, or start from a template" : undefined}
                      className="page-text"
                      rows={1}
                    />
                  </div>
                );
              }

              return (
                <EquationBlockView
                  key={block.id}
                  block={block}
                  preview={previewMode}
                  binding={bindSlots(block)}
                  onCopy={() => copyEquation(block)}
                  onDelete={() => edit((current) => removeBlock(current, block.id))}
                  onRemoveNode={(node) => edit((current) => removeNode(current, block.id, node.id))}
                />
              );
            })}
          </div>
          <p className="nb-hint">
            {mode === "physics"
              ? "Keep units in every step. Tab or arrows move between fields, Enter advances, Shift+Enter adds a note line."
              : "Tab or arrows move between fields, Enter advances, Shift+Enter adds a note line."}
          </p>
          {footer}
        </div>
        <p className="nb-status" role="status" aria-live="polite">
          {copyStatus}
        </p>
      </div>
      <TemplatePanel
        title={templatesTitle}
        templates={templates}
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onInsert={insertTemplate}
        disabled={previewMode}
      />
    </div>
  );
});
