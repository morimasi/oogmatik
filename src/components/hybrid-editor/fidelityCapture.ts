export type FidelityCaptureMode = 'fidelity' | 'vector';
export type FidelityCaptureDisposition = 'apply' | 'retry' | 'discard';

export const getFidelityCaptureDisposition = (
  capturedSignature: string,
  currentSignature: string,
  mode: FidelityCaptureMode
): FidelityCaptureDisposition => {
  if (mode !== 'fidelity') return 'discard';
  return capturedSignature === currentSignature ? 'apply' : 'retry';
};
