/**
 * BDMIND - Lokal Whisper ASR Web Worker (v3.0)
 * KVKK %100 uyumlu cihaz içi konuşma tanıma (WebGPU / WASM).
 * Ana UI iş parçacığını bloklamadan Float32Array ses parçalarını metne dönüştürür.
 */

export interface AsrWorkerRequest {
  type: 'init' | 'transcribe';
  modelId?: string;
  audio?: Float32Array;
}

export interface AsrWorkerResponse {
  type: 'ready' | 'result' | 'error';
  text?: string;
  chunks?: Array<{ text: string; timestamp: [number, number | null] }>;
  error?: string;
}

type PipelineFn = (
  task: string,
  model: string,
  options?: Record<string, unknown>
) => Promise<(audio: Float32Array, opts?: Record<string, unknown>) => Promise<{ text?: string; chunks?: Array<{ text: string; timestamp: [number, number | null] }> }>>;

let transcriber: ((audio: Float32Array, opts?: Record<string, unknown>) => Promise<{ text?: string; chunks?: Array<{ text: string; timestamp: [number, number | null] }> }>) | null = null;

self.onmessage = async (event: MessageEvent<AsrWorkerRequest>) => {
  const { type, modelId = 'onnx-community/whisper-base', audio } = event.data;

  if (type === 'init') {
    try {
      const dynamicImport = new Function('m', 'return import(m)') as (m: string) => Promise<{ pipeline: PipelineFn }>;
      const { pipeline } = await dynamicImport('@huggingface/transformers');
      const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
      transcriber = await pipeline('automatic-speech-recognition', modelId, {
        device: hasWebGpu ? 'webgpu' : 'wasm',
      });
      self.postMessage({ type: 'ready' } satisfies AsrWorkerResponse);
    } catch (err) {
      self.postMessage({
        type: 'error',
        error: err instanceof Error ? err.message : 'Lokal ASR modeli yüklenemedi',
      } satisfies AsrWorkerResponse);
    }
    return;
  }

  if (type === 'transcribe' && audio) {
    if (!transcriber) {
      self.postMessage({ type: 'error', error: 'ASR Worker henüz başlatılmadı' } satisfies AsrWorkerResponse);
      return;
    }
    try {
      const output = await transcriber(audio, {
        language: 'turkish',
        return_timestamps: 'word',
      });
      self.postMessage({
        type: 'result',
        text: output.text ?? '',
        chunks: output.chunks ?? [],
      } satisfies AsrWorkerResponse);
    } catch (err) {
      self.postMessage({
        type: 'error',
        error: err instanceof Error ? err.message : 'Transkripsiyon hatası',
      } satisfies AsrWorkerResponse);
    }
  }
};
