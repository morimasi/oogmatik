import React, { useEffect, useRef } from 'react';
import rough from 'roughjs';

interface SketchBoxProps {
  children: React.ReactNode;
  stroke?: string;
  fill?: string;
  roughness?: number;
  className?: string;
}

/**
 * Rough.js tabanlı el çizimi estetiğinde SVG çerçeve bileşeni.
 * A4 baskıda net ve sıcak pedagojik kutular üretir.
 */
export const SketchBox: React.FC<SketchBoxProps> = ({
  children,
  stroke = '#4F46E5',
  fill = 'rgba(79, 70, 229, 0.04)',
  roughness = 1.2,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg) return;

    const draw = () => {
      const width = container.offsetWidth;
      const height = container.offsetHeight;
      if (width <= 0 || height <= 0) return;

      while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
      }

      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(height));

      const rc = rough.svg(svg);
      const rect = rc.rectangle(4, 4, Math.max(10, width - 8), Math.max(10, height - 8), {
        stroke,
        strokeWidth: 1.5,
        fill,
        fillStyle: 'solid',
        roughness,
      });
      svg.appendChild(rect);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(container);
    return () => observer.disconnect();
  }, [stroke, fill, roughness]);

  return (
    <div ref={containerRef} className={`relative p-4 ${className}`}>
      <svg
        ref={svgRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
};
