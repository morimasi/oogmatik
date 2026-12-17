import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  useDraggable,
  useDroppable,
  closestCenter,
} from '@dnd-kit/core';

export interface MatchingPairItem {
  id: string;
  prompt: string;
  target: string;
}

interface InteractiveMatchingBoxProps {
  pairs: MatchingPairItem[];
  onComplete?: (matches: Record<string, string>) => void;
}

const DraggableTerm: React.FC<{ id: string; label: string }> = ({ id, label }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="px-3 py-2 rounded-lg bg-indigo-600/20 border border-indigo-400/40 text-indigo-100 text-xs font-medium cursor-grab select-none"
    >
      {label}
    </div>
  );
};

const DropTarget: React.FC<{ id: string; prompt: string; matchedLabel?: string }> = ({
  id,
  prompt,
  matchedLabel,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-800/60 border border-slate-700">
      <span className="text-xs text-slate-200 flex-1">{prompt}</span>
      <div
        ref={setNodeRef}
        className={`w-40 min-h-[36px] px-2 py-1 rounded-lg border-2 border-dashed flex items-center justify-center text-xs transition-colors ${
          isOver ? 'border-teal-400 bg-teal-500/10' : 'border-slate-600 bg-slate-900/50'
        }`}
      >
        {matchedLabel ? (
          <span className="text-teal-300 font-semibold truncate">{matchedLabel}</span>
        ) : (
          <span className="text-slate-500 italic">Buraya bırak</span>
        )}
      </div>
    </div>
  );
};

/**
 * @dnd-kit/core tabanlı etkileşimli eşleştirme kutusu.
 */
export const InteractiveMatchingBox: React.FC<InteractiveMatchingBoxProps> = ({
  pairs,
  onComplete,
}) => {
  const [matches, setMatches] = useState<Record<string, string>>({});

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const termId = String(active.id);
    const targetId = String(over.id);

    setMatches((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[k] === termId) delete next[k];
      });
      next[targetId] = termId;
      onComplete?.(next);
      return next;
    });
  };

  const usedTermIds = new Set(Object.values(matches));
  const availableTerms = pairs.filter((p) => !usedTermIds.has(p.id));

  return (
    <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-lexend">
        <div className="md:col-span-2 space-y-2">
          {pairs.map((pair) => {
            const matchedId = matches[pair.id];
            const matched = pairs.find((p) => p.id === matchedId);
            return (
              <DropTarget
                key={pair.id}
                id={pair.id}
                prompt={pair.prompt}
                matchedLabel={matched?.target}
              />
            );
          })}
        </div>
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/80 space-y-2">
          <div className="text-xs font-semibold text-slate-400">Kavram Havuzu</div>
          {availableTerms.length === 0 ? (
            <div className="text-xs text-emerald-400 italic">Tüm eşleştirmeler tamamlandı.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableTerms.map((item) => (
                <DraggableTerm key={item.id} id={item.id} label={item.target} />
              ))}
            </div>
          )}
        </div>
      </div>
    </DndContext>
  );
};
