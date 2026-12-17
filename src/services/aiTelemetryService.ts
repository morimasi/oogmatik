export interface AITelemetryEvent {
  anonymousStudentHash: string;
  promptVersion: string;
  model: string;
  latencyMs: number;
  cached: boolean;
  timestamp: string;
}

const telemetryBuffer: AITelemetryEvent[] = [];

/**
 * KVKK Madde 6 uyumlu: Öğrenci adı/TCKN yerine yalnızca anonim hash ile
 * AI çağrı gecikmesi ve prompt versiyonunu izler.
 */
export function anonymizeStudentId(studentId: string): string {
  let hash = 0;
  for (let i = 0; i < studentId.length; i++) {
    hash = (hash << 5) - hash + studentId.charCodeAt(i);
    hash |= 0;
  }
  return `OGR-${Math.abs(hash).toString(16).toUpperCase().padStart(6, '0')}`;
}

export function recordAITelemetry(
  studentId: string,
  promptVersion: string,
  model: string,
  latencyMs: number,
  cached = false
): AITelemetryEvent {
  const event: AITelemetryEvent = {
    anonymousStudentHash: anonymizeStudentId(studentId),
    promptVersion,
    model,
    latencyMs,
    cached,
    timestamp: new Date().toISOString(),
  };
  telemetryBuffer.push(event);
  if (telemetryBuffer.length > 200) {
    telemetryBuffer.shift();
  }
  return event;
}

export function getRecentAITelemetry(): readonly AITelemetryEvent[] {
  return telemetryBuffer;
}
