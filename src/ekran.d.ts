import type { Kopru } from './kopru.ts';
export interface Ekran { yenile(): void; tazele(): void; uyan(): void; git(bolum: string): void; kare(k: string): [number, number]; kapat(): void }
export function ekran(kutu: HTMLElement, kopru: Kopru, resim: Record<string, string>): Ekran;
