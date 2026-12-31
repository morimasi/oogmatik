declare module '@vercel/node' {
    export interface VercelRequest {
        method?: string;
        body?: unknown;
        query: Record<string, string | string[] | undefined>;
        url?: string;
        headers: Record<string, string | string[] | undefined>;
        socket: { remoteAddress?: string };
    }
    export interface VercelResponse {
        headersSent: boolean;
        setHeader: (name: string, value: string) => VercelResponse;
        status: (code: number) => { json: (data: unknown) => VercelResponse; end: () => VercelResponse; send: (data: unknown) => VercelResponse };
    }
}

declare let process: {
    env: {
        NODE_ENV: string;
        [key: string]: string | undefined;
    };
    cwd: () => string;
};
declare module '@realtimex/piper-tts-web' {
  const mod: unknown;
  export default mod;
  export = mod;
}

declare module '@huggingface/transformers' {
  const mod: unknown;
  export default mod;
  export = mod;
}
