import React, { useEffect, useRef } from 'react';
import * as fabric from 'fabric';
import type { ContentBlock } from '../../types/activityStudio';

interface FabricA4CanvasProps {
  blocks: ContentBlock[];
  onBlockMove: (id: string, x: number, y: number, width: number, height: number) => void;
}

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

/**
 * Fabric.js v6 tabanlı, 210x297mm (794x1123px) oranlı A4 sürükle-bırak sahnesi.
 */
export const FabricA4Canvas: React.FC<FabricA4CanvasProps> = ({ blocks, onBlockMove }) => {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);

  useEffect(() => {
    if (!canvasElRef.current) return;

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: A4_WIDTH,
      height: A4_HEIGHT,
      backgroundColor: '#FFFFFF',
      selection: true,
    });
    fabricRef.current = canvas;

    blocks.forEach((block, index) => {
      const textValue = typeof block.content === 'string' ? block.content : `Blok ${index + 1}`;
      const textbox = new fabric.Textbox(textValue, {
        left: block.x ?? 40,
        top: block.y ?? 40 + index * 90,
        width: block.width ?? 700,
        fontSize: block.type === 'title' ? 20 : 14,
        fontFamily: 'Lexend, sans-serif',
        fill: '#1E293B',
        borderColor: '#4F46E5',
        cornerColor: '#4F46E5',
        cornerSize: 8,
        transparentCorners: false,
      });

      textbox.set('data', { id: block.id });
      canvas.add(textbox);
    });

    canvas.on('object:modified', (event) => {
      const target = event.target;
      if (!target) return;
      const meta = target.get('data') as { id?: string } | undefined;
      if (!meta?.id) return;

      onBlockMove(
        meta.id,
        Math.round(target.left ?? 0),
        Math.round(target.top ?? 0),
        Math.round((target.width ?? 200) * (target.scaleX ?? 1)),
        Math.round((target.height ?? 60) * (target.scaleY ?? 1))
      );
    });

    return () => {
      void canvas.dispose();
      fabricRef.current = null;
    };
  }, [blocks, onBlockMove]);

  return (
    <div className="overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-inner">
      <canvas ref={canvasElRef} className="mx-auto shadow-md" />
    </div>
  );
};
