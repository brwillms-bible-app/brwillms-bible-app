// Type declarations for scripts/lib/speakerCheckConfig.mjs (used by tests/speaker-check.test.ts).
export declare const sixVoices: Record<string, string>;
export declare const femaleSpeakers: string[];
export declare const maleSpeakers: string[];
export declare const nonHumanReadByRoger: Record<string, string>;
export declare const unquotedDiscourseSpeakers: Record<string, string[]>;
export declare const scheduledBaseline: Record<string, unknown>;
declare const config: {
  sixVoices: typeof sixVoices;
  femaleSpeakers: typeof femaleSpeakers;
  maleSpeakers: typeof maleSpeakers;
  nonHumanReadByRoger: typeof nonHumanReadByRoger;
  unquotedDiscourseSpeakers: typeof unquotedDiscourseSpeakers;
  scheduledBaseline: typeof scheduledBaseline;
};
export default config;
