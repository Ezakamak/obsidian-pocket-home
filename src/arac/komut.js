/* Kısayollar: öbür eklentilerin ve Obsidian'ın komutları tek dokunuşla. Liste ayarda durur; seçme, sıralama ve çalıştırma ../komut.ts'te. */
import { _t } from '../dil.ts';
import { bildirKur } from './liste.js';

export function komut({ x, D, V, A, val }) {
	const { c, $, $$, esc, I, paint, toast, calm } = x, ci = $('.ci', c), K = x.N.komut, bildir = bildirKur(x, D);
	/* dz: düzenleme açık. ad: kutuya yazılan, daha kaydedilmemiş adlar; düğmeye basmak odağı bozmayabilir, her eylemden önce yazılır */
	let dz = false; const ad = new Map();
	const adYaz = () => { for (const [id, a] of ad) K.adlandir(id, a); ad.clear(); };
	/* simge eklentinin kendi çizimidir; yoksa bizim düz simgemiz */
	const simge = (s) => `<i class="komut-i" aria-hidden="true">${s || I('komut')}</i>`;
	const satir = (q) => `<button class="rw komut-r ${q.var ? '' : 'komut-yok'}" data-km="${esc(q.id)}">${simge(q.ikon)}<span>${esc(q.ad)}<small>${q.var ? esc(q.eklenti) : _t('Eklenti kapalı')}</small></span></button>`;
	const duzen = (q, i, l) => `<div class="rw komut-d" data-k="${esc(q.id)}"><input data-komut="${esc(q.id)}" aria-label="${_t('Kısayolun adı')}" value="${esc(ad.get(q.id) ?? q.ad)}" autocomplete="off" enterkeyhint="done" maxlength="40"><button class="ib komut-yu" data-t2="kmu" data-a2="${esc(q.id)}" aria-label="${_t('{0} yukarı', esc(q.ad))}" ${i ? '' : 'disabled'}>${I('back')}</button><button class="ib komut-as" data-t2="kma" data-a2="${esc(q.id)}" aria-label="${_t('{0} aşağı', esc(q.ad))}" ${i < l.length - 1 ? '' : 'disabled'}>${I('back')}</button><button class="ib" data-t2="kms" data-a2="${esc(q.id)}" aria-label="${_t('{0} kaldır', esc(q.ad))}">${I('cop')}</button></div>`;
	V.komut = () => {
		if (!c.classList.contains('s') || !$('.komut-kok', ci)) { dz = false; ad.clear(); }
		const l = K.liste();
		if (!l.length) {
			const o = K.oneri(); dz = false;
			return `<div class="komut-kok"><p class="sub">${_t('Öbür eklentilerin komutlarını buraya koy, tek dokunuşla çalışsın.')}</p>${o.length ? `<h3>${_t('Öneriler')}</h3>${o.map((q) => `<button class="rw komut-r" data-t2="kmo" data-a2="${esc(q.id)}">${simge(q.svg)}<span>${esc(q.ad)}<small>${esc(q.eklenti || 'Obsidian')}</small></span>${I('plus')}</button>`).join('')}` : ''}<button class="sv" data-t2="kmy">${_t('Komut seç')}</button></div>`;
		}
		return `<div class="komut-kok"><div class="komut-l ${dz ? 'dz' : ''}">${l.map(dz ? duzen : satir).join('')}</div><div class="tb komut-t"><button data-t2="kmd">${dz ? _t('Bitti') : _t('Düzenle')}</button>${dz ? '' : `<button class="p" data-t2="kmy">${_t('Komut ekle')}</button>`}</div></div>`;
	};
	val.komut = () => _t('Kısayollar');
	A.kmy = () => { adYaz(); K.sec((a) => { paint(); toast(a + _t(' eklendi')); }); };
	A.kmo = (id) => { const q = K.oneri().find((k) => k.id === id); if (q) K.ekle(q); paint(); };
	A.kmd = () => { adYaz(); dz = !dz; paint(); };
	/* yer değiştiren iki satır eski yerinden kayar; odak düğmede kalır */
	const tasi = (id, yon) => {
		adYaz();
		const eski = new Map($$('.komut-d', ci).map((e) => [e.dataset.k, e.offsetTop])), odak = ci.contains(c.ownerDocument.activeElement);
		K.tasi(id, yon); paint();
		const l = $$('.komut-d', ci);
		if (!calm.matches) for (const e of l) { const y = (eski.get(e.dataset.k) ?? e.offsetTop) - e.offsetTop; if (y) e.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' }); }
		if (odak) { const e = l.find((q) => q.dataset.k === id), b = e && ($(yon < 0 ? '.komut-yu:not(:disabled)' : '.komut-as:not(:disabled)', e) ?? $('.ib:not(:disabled)', e)); b?.focus({ preventScroll: true }); }
	};
	A.kmu = (id) => tasi(id, -1); A.kma = (id) => tasi(id, 1);
	A.kms = (id) => { adYaz(); const q = K.liste().find((k) => k.id === id), geri = K.sil(id); paint(); if (q && geri) bildir(q.ad + _t(' kaldırıldı'), () => { geri(); paint(); }); };
	ci.addEventListener('input', (e) => { const id = e.target.dataset?.komut; if (id !== undefined) { e.stopPropagation(); ad.set(id, e.target.value); } });
	ci.addEventListener('change', (e) => { if (e.target.dataset?.komut !== undefined) adYaz(); });

	/** Ana ekran kartı: küçükte dört, genişte sekiz düğme. Aradaki boşluk ekranı açar. */
	V.komut.ev = (z, g, bos) => {
		const gn = z !== 's', l = K.liste().slice(0, gn ? 8 : 4);
		return l.length ? `${g('')}<div class="komut-ev ${gn ? 'gn_' : ''} ${gn && l.length < 5 ? 'az' : ''}" style="--n:${gn ? Math.max(3, Math.min(4, l.length)) : 2}">${l.map((q) => `<button class="${q.var ? '' : 'komut-yok'}" data-km="${esc(q.id)}" aria-label="${esc(q.ad)}">${simge(q.ikon)}<span>${esc(q.ad)}</span></button>`).join('')}</div>` : g(bos);
	};
	/** Komut bir pencere ya da not açabilir: önce bizim sayfamız kapanır ki açılan öne gelsin, dönünce ana ekran görünsün. */
	return { calistir(id) { if (K.liste().some((q) => q.id === id && q.var)) x.kapan(); K.calistir(id); }, ayril() { adYaz(); dz = false; } };
}
