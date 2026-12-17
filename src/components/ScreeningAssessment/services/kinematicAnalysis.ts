export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
  timestamp: number;
}

export interface KinematicMetrics {
  totalDurationMs: number;
  totalPoints: number;
  totalDistancePx: number;
  averageVelocityPxPerMs: number;
  maxPressure: number;
  averagePressure: number;
  pauseCount: number;
}

/**
 * PointerEvent koordinat dizisinden görsel-motor koordinasyon metriklerini hesaplar.
 */
export function analyzeKinematics(points: StrokePoint[], pauseThresholdMs = 350): KinematicMetrics {
  if (points.length < 2) {
    return {
      totalDurationMs: 0,
      totalPoints: points.length,
      totalDistancePx: 0,
      averageVelocityPxPerMs: 0,
      maxPressure: points[0]?.pressure ?? 0,
      averagePressure: points[0]?.pressure ?? 0,
      pauseCount: 0,
    };
  }

  const totalDurationMs = Math.max(0, points[points.length - 1].timestamp - points[0].timestamp);
  let totalDistancePx = 0;
  let maxPressure = 0;
  let pressureSum = 0;
  let pauseCount = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.pressure > maxPressure) maxPressure = p.pressure;
    pressureSum += p.pressure;

    if (i > 0) {
      const prev = points[i - 1];
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      totalDistancePx += Math.sqrt(dx * dx + dy * dy);
      if (p.timestamp - prev.timestamp >= pauseThresholdMs) {
        pauseCount += 1;
      }
    }
  }

  const averageVelocityPxPerMs = totalDurationMs > 0 ? totalDistancePx / totalDurationMs : 0;

  return {
    totalDurationMs: Math.round(totalDurationMs),
    totalPoints: points.length,
    totalDistancePx: Number(totalDistancePx.toFixed(2)),
    averageVelocityPxPerMs: Number(averageVelocityPxPerMs.toFixed(3)),
    maxPressure: Number(maxPressure.toFixed(2)),
    averagePressure: Number((pressureSum / points.length).toFixed(2)),
    pauseCount,
  };
}
