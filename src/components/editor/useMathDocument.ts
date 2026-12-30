import { useCallback, useEffect, useReducer, useRef } from "react";
import { parseMathDocument, serializeMathDocument, type MathDocument } from "../MathAST";

interface MathEditorState {
  document: MathDocument;
  undoStack: MathDocument[];
  redoStack: MathDocument[];
  /** True only for documents produced by the student, which are the ones to save. */
  edited: boolean;
}

type MathEditorAction =
  | { type: "edit"; update: (document: MathDocument) => MathDocument }
  | { type: "replace"; document: MathDocument }
  | { type: "undo" }
  | { type: "redo" };

function reducer(state: MathEditorState, action: MathEditorAction): MathEditorState {
  if (action.type === "replace") {
    return { document: action.document, undoStack: [], redoStack: [], edited: false };
  }
  if (action.type === "undo") {
    const previous = state.undoStack[state.undoStack.length - 1];
    if (!previous) return state;
    return {
      document: previous,
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, state.document],
      edited: true,
    };
  }
  if (action.type === "redo") {
    const next = state.redoStack[state.redoStack.length - 1];
    if (!next) return state;
    return {
      document: next,
      undoStack: [...state.undoStack, state.document].slice(-50),
      redoStack: state.redoStack.slice(0, -1),
      edited: true,
    };
  }
  const document = action.update(state.document);
  if (document === state.document) return state;
  return { document, undoStack: [...state.undoStack, state.document].slice(-50), redoStack: [], edited: true };
}

/**
 * Keeps the editor document and the stored string in step, one direction at a time:
 * a new outside value replaces the document (and is never echoed back), while an edit
 * reports the new string. Syncing both ways off each other looped forever when the
 * saved notes arrived after the editor had mounted.
 */
export function useMathDocument(value: string, onChange: (nextSerializedValue: string) => void) {
  const [state, dispatch] = useReducer(reducer, value, (initialValue) => ({
    document: parseMathDocument(initialValue),
    undoStack: [],
    redoStack: [],
    edited: false,
  }));
  const syncedValueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (value === syncedValueRef.current) return;
    syncedValueRef.current = value;
    dispatch({ type: "replace", document: parseMathDocument(value) });
  }, [value]);

  useEffect(() => {
    if (!state.edited) return;
    const serialized = serializeMathDocument(state.document);
    if (serialized === syncedValueRef.current) return;
    syncedValueRef.current = serialized;
    onChangeRef.current(serialized);
  }, [state]);

  const edit = useCallback(
    (update: (document: MathDocument) => MathDocument) => dispatch({ type: "edit", update }),
    [],
  );
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  return {
    document: state.document,
    canUndo: state.undoStack.length > 0,
    canRedo: state.redoStack.length > 0,
    edit,
    undo,
    redo,
  };
}
