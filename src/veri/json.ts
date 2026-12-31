/* Dışarıdan gelen JSON'u okuma. Alanların türü bilinmez: eksik ya da başka türdeki alan hata vermez, okuyan kendi varsayılanına döner. */
/** Okunamayan metin: null. */
export const jsonOku = (s: string): unknown => { try { return JSON.parse(s) as unknown; } catch { return null; } };
/** x?.a?.[0]?.b yerine alan(x, 'a', 0, 'b') */
export function alan(x: unknown, ...yol: (string | number)[]): unknown {
	for (const k of yol) { if (x === null || x === undefined) return undefined; x = (x as Record<string | number, unknown>)[k]; }
	return x;
}
export const dizi = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
export const tamSayi = (x: unknown): x is number => Number.isInteger(x);
/** Tek değer bazı kaynaklarda dizi içinde gelir (["a"] → a); nesne ve boş değer '' olur. */
export const yaziya = (x: unknown): string => (Array.isArray(x) ? x.map(yaziya).join(',') : typeof x === 'string' || typeof x === 'number' || typeof x === 'boolean' ? String(x) : '');
/** Yakalanan her şey Error olmayabilir; ileti değişmez. */
export const hataya = (x: unknown): Error => (x instanceof Error ? x : new Error(String(x)));
