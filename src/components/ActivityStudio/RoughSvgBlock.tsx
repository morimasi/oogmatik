import React, { useEffect, useRef } from 'react';
import rough from 'roughjs';

interface RoughSvgBlockProps {
  title: string;
  items: string[];
}

/**
 * Rough.js tabanlı, disleksi dostu yüksek kontrastlı vektörel SVG kutu/çerçeve bileşeni.
 */
export const RoughSvgBlock: React.FC<RoughSvgBlockProps> = ({ title, items }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    const rc = rough.svg(svg);
    const frame = rc.rectangle(6, 6, 680, 96, {
      stroke: '#4F46E5',
      strokeWidth: 2,
      roughness: 1.2,
      fill: '#EEF2FF',
      fillStyle: 'solid',
    });
    svg.appendChild(frame);
  }, [title, items]);

  return (
    <div className="relative my-3">
      <svg ref={svgRef} width={692} height={108} className="w-full max-w-[692px]" />
      <div
        className="pointer-events-none absolute inset-0 flex flex-col justify-center px-6"
        style={{ fontFamily: 'Lexend, sans-serif' }}
      >
        <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">{title}</div>
        <div className="mt-1 text-base font-semibold text-slate-900">{items.join(' • ')}</div>
      </div>
    </div>
  );
};
