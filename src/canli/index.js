/*
 * Canlı bilgi kartları: hepsi isteğe bağlı. Araçlar'dan eklenmeden hiçbir istek gitmez, kaldırılınca önbelleği silinir.
 * Her kart kendi dosyasındadır: <ad>.js (kart ve ekran), <ad>.en.ts (İngilizce), <ad>.css (biçim), ../veri/<ad>.ts (ayrıştırma).
 * Modül: { id, renk, ikon, boy: 'ws'|'sw'|'w'|'s', ad(), aciklama(), kur(y) }. kur bir kez çağrılır, şunları döner:
 *   kart(z)     ana ekran kartının içi; z: 's' küçük, 'w' geniş
 *   ekran()     ayrıntı ekranı
 *   ayarlar()   (isteğe bağlı) o kartın ayarları, kendi ekranında; y.yer() düğmesiyle açılır
 *   hazir()     (isteğe bağlı) false iken ekran yerine ayarlar çizilir: il seçilmeden bilgi yoktur
 *   ayarAd()    (isteğe bağlı) ayarlar açıkken başlık
 *   geri()      (isteğe bağlı) üstteki geri oku: bir iç sayfa kapandıysa true; false dönerse Araçlar'a dönülür
 *   eylem       { ad(arg) }  y.ey('ad', arg) ile bağlanır; sonra ekran yeniden çizilir (false dönerse çizilmez)
 *   form        { ad() }     y.form('ad', …) gönderilince
 *   sonra(kap)  (isteğe bağlı) ekran her çizilince; ayril() ekran kapanınca; tik() saniyede on kez, yalnız ekran açıkken
 *   kartTik()   (isteğe bağlı) saniyede on kez, hiçbir araç açık değilken: ana ekran kartının kendi hareketi
 *   uyan()      (isteğe bağlı) bağlantı gelince ya da uygulama öne gelince: kartın kendi beklemesi varsa kısalır (hizmetinki kendiliğinden kısalır)
 * Kullanıcının başlatmadığı çizim x.ciz() ile istenir: yazarken, taşırken, düzenlerken bekler. y.paint() yalnız dokunuşun karşılığıdır.
 */
import { _t } from '../dil.ts';
import { namaz } from './namaz.js';
import { eczane } from './eczane.js';
import { yakit } from './yakit.js';
import { f1 } from './f1.js';
import { sinema } from './sinema.js';
import { epic } from './epic.js';
import { takim } from './ortak.js';

export const CANLI = [namaz, eczane, yakit, f1, sinema, epic];
export const canliIkon = Object.fromEntries(CANLI.map((m) => [m.id, m.ikon]));
/** x: ekran.js'in araç takımı (X0) */
export function canliKur(x) {
	const M = {};
	for (const m of CANLI) { const y = takim(m, x); M[m.id] = { m, y, ...m.kur(y) }; }
	/* bir kartın hatası ana ekranı düşürmesin */
	const koru = (id, is) => { try { return is(); } catch (e) { console.error('Pocket Home kartı ' + id, e); return `<strong class="m">${M[id].m.ad()}</strong><span>${_t('Şu an gösterilemiyor')}</span>`; } };
	const bitti = new Set(), ayarda = (q) => !!q.ayarlar && (!!q.y.T.ayar || (q.hazir ? !q.hazir() : false));
	return {
		var_: (id) => !!M[id],
		kart: (id, z) => koru(id, () => M[id].kart(z)),
		/** Üst çubuk ekran.js'te: geri, başlık, ana ekrana koy. */
		baslik: (id) => { const q = M[id]; return ayarda(q) && q.ayarAd ? q.ayarAd() : q.m.ad(); },
		geri: (id) => { const q = M[id]; if (q.y.T.ayar && (!q.hazir || q.hazir())) { q.y.T.ayar = 0; q.y.basa(); return true; } return !!q.geri?.(); },
		govde: (id) => koru(id, () => (ayarda(M[id]) ? M[id].ayarlar() : M[id].ekran())),
		act(t, a) {
			const i = t.indexOf('.'), q = i > 0 && M[t.slice(0, i)], ad = t.slice(i + 1);
			if (!q) return false;
			let r;
			if (ad === '@') { const [k, ...v] = a.split(','); q.y.T[k] = v.join(','); q.y.basa(); }
			else if (ad === 'ayar') { q.y.T.ayar = q.y.T.ayar ? 0 : 1; q.y.basa(); }
			else if (ad === 'yeniden') q.y.yeniden();
			else r = q.eylem?.[ad]?.(a);
			if (r !== false) x.paint();
			return true;
		},
		submit(t) { const i = t.indexOf('.'), q = i > 0 && M[t.slice(0, i)]; if (!q) return false; if (q.form?.[t.slice(i + 1)]?.() !== false) x.paint(); return true; },
		sonra: (id, kap) => { try { M[id]?.sonra?.(kap); } catch (e) { console.error('Pocket Home kartı ' + id, e); } },
		ayril: (id) => { const q = M[id]; if (!q) return; q.y.T.ayar = 0; q.ayril?.(); },
		tik(id) {
			let yeni = false;
			x.$$('[data-gs]', x.c).forEach((e) => { const t = +e.dataset.gs, v = M.namaz.y.sure(t - Date.now(), e.dataset.gb); if (e.textContent !== v) e.textContent = v; if (t <= Date.now() && !bitti.has(t)) { bitti.add(t); yeni = true; } });
			if (id) M[id]?.tik?.(); else for (const q of Object.values(M)) q.kartTik?.();
			if (yeni) x.ciz();
		},
		uyan() { for (const q of Object.values(M)) q.uyan?.(); },
		kapat() { for (const q of Object.values(M)) q.ayril?.(); },
	};
}
