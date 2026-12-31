import type { Kopru } from './kopru.ts';
export interface Ekran { yenile(): void; git(bolum: string): void; kapat(): void }
export function ekran(kutu: HTMLElement, kopru: Kopru, resim: Record<string, string>): Ekran;
