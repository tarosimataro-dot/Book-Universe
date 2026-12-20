import type { Scene } from "./types";

export const TE: string, BL: string, OR: string, YE: string, PU: string, GR: string, TX: string, SB: string, MI: string, GO: string;
export function mk(): Scene & Record<string, unknown>;
export function TW(text: string, fontSize: number): number;
export function WR(text: string, maxWidth: number, fontSize: number, maxLines?: number): string[];
export const TPL: Record<string, (spec: Record<string, unknown>) => Scene>;
export function LINT(scene: Scene): string[];
