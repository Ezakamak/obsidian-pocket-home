/* Ekrana giren bütün HTML buradan geçer: Obsidian'ın temizleyicisi betikleri ve olay özniteliklerini atar.
 * Temizleyicinin tanımadıkları ondan saklanır, sonra denetlenerek yerine konur: resim adresi (blob:, app:), vector-effect, autocorrect. */
import { sanitizeHTMLToDom } from 'obsidian';
/* gömülü resimler blob:, kasadakiler app: ya da telefonda capacitor: ve localhost, uzaktakiler yalnız https */
const RESIM = /^(?:https:|blob:|app:|capacitor:|file:|data:image\/|http:\/\/localhost(?:[:/]|$))/i;
/** HTML metninden hazır parça. */
export function parca(h) {
	const f = sanitizeHTMLToDom(String(h ?? '').replace(/ (src|vector-effect|autocorrect|referrerpolicy)="/g, ' data-c-$1="'));
	for (const e of f.querySelectorAll('[data-c-src]')) {
		const u = e.getAttribute('data-c-src'); e.removeAttribute('data-c-src');
		if (e.hasAttribute('data-c-referrerpolicy')) { e.referrerPolicy = 'no-referrer'; e.removeAttribute('data-c-referrerpolicy'); }
		if (e.tagName === 'IMG' && RESIM.test(u)) e.src = u;
	}
	for (const a of ['vector-effect', 'autocorrect']) for (const e of f.querySelectorAll(`[data-c-${a}]`)) { e.setAttribute(a, e.getAttribute('data-c-' + a)); e.removeAttribute('data-c-' + a); }
	for (const e of f.querySelectorAll('a[href^="https:"]')) { e.target = '_blank'; e.rel = 'noopener'; }
	return f;
}
/** Öğenin içini değiştirir. */
export const htmlYaz = (e, h) => { e.replaceChildren(parca(h)); };
/** Öğenin kendisini değiştirir. */
export const htmlKoy = (e, h) => { e.replaceWith(parca(h)); };
/** Çizimin (svg) içini değiştirir: parçalar svg içinde okunmazsa tanınmaz. */
export const svgYaz = (e, h) => { e.replaceChildren(...(h ? parca(`<svg>${h}</svg>`).firstElementChild.childNodes : [])); };
/** Yüklenemeyen resim (data-sil) yerinden kalkar. Resim hatası yukarı çıkmaz, inerken yakalanır. */
export const resimSil = (kap, signal) => kap.addEventListener('error', (e) => { if (e.target.matches?.('img[data-sil]')) e.target.remove(); }, { capture: true, signal });
