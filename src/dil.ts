/*
 * Arayüz dili. Kaynak metin Türkçedir ve anahtarın kendisidir: _t ('{0} kart var', n).
 * İngilizcesi en.ts'de. "|" sonrası yalnız anlam ayırır, gösterilmez: _t ('At|taş').
 * İngilizcede çoğul: "{0} card{0||s}" → 1 card, 2 cards.
 */
import { EN } from './en.ts';
let en = false;
export const dilSec = (d: 'tr' | 'en'): void => { en = d === 'en'; };
export const ingilizce = (): boolean => en;
/** Tarih, sayı ve sıralama için bölge. */
export const yer = (): string => (en ? 'en-GB' : 'tr-TR');
export const _t = (k: string, ...a: unknown[]): string => ((en && EN[k]) || k.replace(/\|[^|{}]*$/, '')).replace(/\{(\d)(?:\|([^|{}]*)\|([^|{}]*))?\}/g, (_, i: string, bir?: string, cok?: string) => (bir === undefined ? String(a[+i]) : (Number(a[+i]) === 1 ? bir : cok) ?? ''));
