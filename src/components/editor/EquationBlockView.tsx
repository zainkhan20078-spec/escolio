import { Copy, Trash2 } from "lucide-react";
import type { EquationBlock, MathNode } from "../MathAST";
import { EquationNode, type SlotBinding } from "./EquationNode";
import { useSnapToGrid } from "./useSnapToGrid";

interface EquationBlockViewProps {
  block: EquationBlock;
  preview: boolean;
  binding: SlotBinding;
  onCopy: () => void;
  onDelete: () => void;
  onRemoveNode: (node: MathNode) => void;
}

export function EquationBlockView({ block, preview, binding, onCopy, onDelete, onRemoveNode }: EquationBlockViewProps) {
  const { outerRef, innerRef } = useSnapToGrid<HTMLDivElement, HTMLDivElement>();

  return (
    <div ref={outerRef} className="eq">
      {!preview && (
        <div className="eq-margin">
          <button type="button" aria-label="Copy equation" title="Copy equation" onClick={onCopy}>
            <Copy size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Delete equation" title="Delete equation" onClick={onDelete}>
            <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}
      <div ref={innerRef} className="eq-row">
        {block.nodes.map((node) => (
          <EquationNode
            key={node.id}
            node={node}
            preview={preview}
            removable={block.nodes.length > 1 || node.type !== "atom"}
            binding={binding}
            onRemove={() => onRemoveNode(node)}
          />
        ))}
      </div>
    </div>
  );
}
