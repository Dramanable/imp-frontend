/** Discriminated union of all SSE event payloads emitted by the streaming endpoint. */
export type StreamEvent =
  | { type: 'chunk'; content: string }
  | { type: 'note'; content: string }
  | { type: 'done'; fromCache: boolean }
  | { type: 'error'; code: string; message: string; statusCode: number };

export type Lang = 'fr' | 'en';

export type Tone = 'professional' | 'casual' | 'inspiring' | 'expert' | 'custom';

export interface FormState {
  companyDescription: string;
  brief: string;
  tone: Tone;
  customTone: string;
}
