import React, { useRef, useState } from 'react';
import { analyzeKinematics, type KinematicMetrics, type StrokePoint } from '../../services/kinematicAnalysis';

interface MotorAssessmentCanvasProps {
  onMetricsReady?: (metrics: KinematicMetrics) => void;
}

/**
 * PointerEvent (x, y, pressure, performance.now) yakalayan
 * görsel-motor koordinasyon ve kinematik analiz tuvali.
 */
export const MotorAssessmentCanvas: React.FC<MotorAssessmentCanvasProps> = ({ onMetricsReady }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<StrokePoint[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [metrics, setMetrics] = useState<KinematicMetrics | null>(null);

  const capturePoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure || 0.5,
      timestamp: performance.now(),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = capturePoint(e);
    if (!pt) return;
    setIsDrawing(true);
    pointsRef.current.push(pt);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = capturePoint(e);
    if (!pt) return;
    pointsRef.current.push(pt);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.lineTo(pt.x, pt.y);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(1.5, pt.pressure * 4);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const computed = analyzeKinematics(pointsRef.current);
    setMetrics(computed);
    onMetricsReady?.(computed);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    pointsRef.current = [];
    setMetrics(null);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <canvas
        ref={canvasRef}
        width={560}
        height={280}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="rounded-2xl border-2 border-[var(--border-color)] bg-white touch-none cursor-crosshair"
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleClear}
          className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-sm font-medium"
        >
          Temizle
        </button>
        {metrics && (
          <span className="text-xs text-[var(--text-secondary)]">
            Hız: {metrics.averageVelocityPxPerMs} px/ms · Maks Basınç: {metrics.maxPressure} · Duraksama: {metrics.pauseCount}
          </span>
        )}
      </div>
    </div>
  );
};
