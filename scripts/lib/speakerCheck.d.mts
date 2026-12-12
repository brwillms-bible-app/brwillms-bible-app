export interface SpeakerFinding { rule: string; scene: string; passage: string; verses: string; chapter?: number; speaker: string; voiceId: string; voiceName: string; text: string; detail: string }
export interface BookResult { book: string; error?: string; segments: number; aligned: number; unaligned: number; findings: SpeakerFinding[] }
export const RULES: string[];
export function discoverBooks(root: string): { id: string; scriptFile: string; bsbFile: string }[];
export function buildStream(bsb: unknown): unknown;
export function makeResolver(voices: unknown): (speaker: string) => { role: string | null; voiceId: string; explicit: boolean };
export function checkBook(input: { book: string; script: unknown; bsb: unknown; voices: unknown; catalog: unknown; config: unknown }): BookResult;
export function checkRoot(input: { root: string; voicesFile: string; catalogFile: string; config: unknown; only?: string[] }): BookResult[];
export function countByRule(findings: SpeakerFinding[]): Record<string, number>;
