/* Tekrar kartları ve QR kod. Önce: npm run build && node test/tarayici/kur.mjs ; sonra: node test/tarayici/kart.cjs */
let q;
const matrisi = async (t) => { q ??= (await import('qrcode-generator')).default; q.stringToBytes = (s) => [...new TextEncoder().encode(s)]; const k = q(0, 'M'); k.addData(t); k.make(); const n = k.getModuleCount(); return [n, Array.from({ length: n * n }, (_, i) => (k.isDark(Math.floor(i / n), i % n) ? 1 : 0)).join('')]; };
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const NOT = { 'Dersler/Fizik.md': 'Kuvvetin birimi :: Newton\n**İşin** birimi :: [[Birimler|Joule]]\nBasıncın birimi :: Pascal', 'Dersler/Kimya.md': 'Sodyumun simgesi :: Na\n' + 'uzunsoru'.repeat(12) + ' :: <img src=x onerror=alert(1)> ' + 'cevap '.repeat(60) };
	const notla = async (p, n = NOT) => { await p.evaluate(async (n) => { const v = O.app.vault; for (const k of ['Dersler', 'Ekler']) await v.createFolder(k).catch(() => 0); for (const [y, m] of Object.entries(n)) await v.create(y, m); v.ikili = {}; v.createBinary = async (y, b) => { v.ikili[y] = [...new Uint8Array(b)]; }; O.app.fileManager.getAvailablePathForAttachment = async (a) => 'Ekler/' + a; }, n); await p.ilerlet(2500); };
	const kd = async (p) => (await p.ayar()).veri?.kd ?? {}, bekle = (p, ms = 520) => p.waitForTimeout(ms), on = (p) => p.evaluate(() => document.querySelector('.kart-deste>.kart-ust')?.classList.contains('on') ?? null);
	const kare = (p, q = '.kart-qr') => p.evaluate((q) => { const y = document.querySelectorAll(q + ' svg path'), n = +document.querySelector(q + ' svg').getAttribute('viewBox').split(' ')[2] - 8, v = Array(n * n).fill(0); for (const e of [...y].slice(1)) for (const m of e.getAttribute('d').matchAll(/M(\d+) (\d+)h(\d+)/g)) for (let i = 0; i < +m[3]; i++) v[(+m[2] - 4) * n + +m[1] - 4 + i] = 1; return [n, v.join('')]; }, q);

	/* hiç kart yok */
	let p = await ac({ araclar: ['kart'], yerlesim: [['kart', 's']] });
	await p.git('arac:kart');
	iyi('kartsız tek satır ve form', [(await p.yazi('.kart-ilk p')), await p.var_('[data-fm=kq]')], ['Notuna soru :: cevap yaz, kart olsun.', 1]);
	await p.gonder('[data-form=kart]'); iyi('boş kart yazılmaz', await p.yazi('.ts'), 'Soru ve cevap gerekli');
	await p.yaz('[data-fm=kq]', 'Başkent'); await p.yaz('[data-fm=ka]', 'Ankara'); await p.gonder('[data-form=kart]'); await p.ilerlet(1500);
	iyi('kart nota yazıldı ve göründü', [await p.evaluate(() => O.app.vault.d.get('Kartlarım.md')), await p.yazi('.kart-ust .kart-yuz>b')], ['Başkent :: Ankara\n', 'Başkent']);
	await p.close();

	/* deste, çevirme, yanıtlar, geri alma, bitiş */
	p = await ac({ araclar: ['kart'], zaman: '2027-01-01T12:00:00+03:00' }); await notla(p); await p.git('arac:kart');
	iyi('üstte ilk soru, arkada iki kart', [await p.yazi('.kart-ust .kart-yuz>b'), await p.var_('.kart-alt'), await on(p)], ['Kuvvetin birimi', 2, false]);
	iyi('bugün', await p.yazi('.kart-gun'), 'Bugün 0 / 5');
	iyi('düzgün', await p.duzgun(), []);
	await p.bas('[data-t2=kc]'); iyi('çevrildi, aralıklar gerçek', [await on(p), await p.yazi('.kart-dg')], [true, 'Unuttum bugün Zor 1 gün Biliyorum 1 gün']);
	await p.ilerlet(20500); iyi('arka plan yenilemesi çevirmeyi bozmaz', await on(p));
	await p.bas('[data-t2=kr][data-a2="2"]');
	iyi('sıradaki kart kapalı gelir, işaretler ayıklanır', [await on(p), await p.yazi('.kart-ust .kart-yuz>b'), await p.yazi('.kart-arka>b')], [false, 'İşin birimi', 'Joule']);
	iyi('kayıt biçimi aynı', (await kd(p))['Kuvvetin birimi'], { b: 1, d: '2027-01-02', t: '2027-01-01', s: (await kd(p))['Kuvvetin birimi'].s });
	await p.bas('[data-t2=kc]'); await p.bas('[data-t2=kr][data-a2="0"]');
	iyi('anahtar notta yazdığı gibi', Object.keys(await kd(p)), ['Kuvvetin birimi', '**İşin** birimi']);
	iyi('unutulan bugün yine gelecek', await p.yazi('.kart-gun>b'), '1 / 5');
	await p.bas('[data-t2=kgr]'); iyi('geri alınınca kart cevabıyla döner', [Object.keys(await kd(p)), await p.yazi('.kart-ust .kart-yuz>b'), await on(p), await p.var_('[data-t2=kgr]')], [['Kuvvetin birimi'], 'İşin birimi', true, 0]);
	for (const g of [1, 2, 2, 2]) { if (!await on(p)) await p.bas('[data-t2=kc]'); await p.bas(`[data-t2=kr][data-a2="${g}"]`); if (g === 2 && await p.var_('.kart-b3')) iyi('uzun kart taşmıyor, HTML çalışmıyor', [await p.duzgun(), await p.var_('.kart-ust img')], [[], 0]); }
	iyi('bitiş özeti', await p.yazi('.kart-son'), 'Bugünlük bitti Sıradaki yarın, 5 kart 4 Biliyorum 1 Zor 0 Unuttum');
	iyi('önümüzdeki günler ve kutular', [await p.yazi('.kart-gl div'), await p.evaluate(() => [...document.querySelectorAll('.kart-kl b')].map((e) => +e.textContent))], ['5 Cmt', [0, 5, 0, 0, 0, 0]]);
	/* onaysız silinmez, süzgeç yalnız kendi kartlarını siler */
	await p.bas('[data-t2=ksor]'); iyi('önce sorar', [await p.yazi('.kart-alt2 p'), Object.keys(await kd(p)).length], ['5 kartın ilerlemesi silinsin mi?', 5]);
	await p.bas('[data-t2=ksv]'); iyi('vazgeçince durur', [Object.keys(await kd(p)).length, await p.var_('[data-t2=ksif]')], [5, 0]);
	await p.bas('[data-t2=kn][data-a2="Dersler/Fizik.md"]'); await p.bas('[data-t2=ksor]'); await p.bas('[data-t2=ksif]');
	iyi('yalnız Fizik sıfırlandı', [Object.keys(await kd(p)).length, await p.yazi('.kart-gun>b')], [2, '0 / 3']);
	await p.bas('[data-t2=kn][data-a2=""]'); await p.bas('[data-t2=ksor]'); await p.bas('.orb'); await p.git('arac:kart'); iyi('kapanınca yarım kalan onay da kapanır', await p.var_('[data-t2=ksif]'), 0);
	await p.close();

	/* dokunarak kaydırma, hareketli */
	p = await ac({ araclar: ['kart'], hareket: true }); await notla(p); await p.git('arac:kart'); await bekle(p);
	const cdp = await p.context().newCDPSession(p), kutu = () => p.evaluate(() => { const r = document.querySelector('.kart-deste>.kart-ust').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
	const cek = async (dx, dy, { birak = true, adim = 8 } = {}) => { const [a, b] = await kutu(), t = (type, i) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a + dx * i / adim, y: b + dy * i / adim }] }); await t('touchStart', 0); for (let i = 1; i <= adim; i++) { await t('touchMove', i); await bekle(p, 16); } if (birak) { await bekle(p, 120); await t('touchEnd'); } };
	await cek(160, 4); await p.ilerlet(400); iyi('kapalı kart kaydırmayla yanıtlanmaz', Object.keys(await kd(p)), []);
	if (await on(p)) await p.bas('[data-t2=kc]');
	await p.evaluate(() => document.querySelector('.kart-ust').click()); await bekle(p); iyi('dokununca döner', await on(p));
	await cek(50, 2); await bekle(p); iyi('kısa kaydırma geri gelir', [Object.keys(await kd(p)), await on(p), await p.evaluate(() => getComputedStyle(document.querySelector('.kart-ust')).transform)], [[], true, 'none']);
	await cek(0, -140); await bekle(p); iyi('dikey kaydırma paneli kaydırır, kart yerinde', [await p.evaluate(() => document.querySelector('.ci').scrollTop > 60), Object.keys(await kd(p)), await on(p)], [true, [], true]);
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 0; });
	await cek(130, 6, { birak: false });
	iyi('sürüklerken "Biliyorum" yazar', await p.evaluate(() => { const u = document.querySelector('.kart-ust'), o = (q) => +getComputedStyle(u.querySelector(q)).opacity; return [o('.kart-bil'), o('.kart-unut'), /matrix/.test(getComputedStyle(u).transform)]; }), [1, 0, true]); await p.resmi('kart_sag');
	await p.ilerlet(20500); iyi('sürerken yenileme kartı düşürmez', await p.evaluate(() => document.querySelector('.kart-ust').style.transform.startsWith('translateX(13')));
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await bekle(p, 90);
	iyi('sağa: biliyorum, kart uçuyor, yenisi önde', [(await kd(p))['Kuvvetin birimi']?.b, await p.yazi('.kart-deste .kart-yuz>b')], [1, 'İşin birimi']);
	await bekle(p); iyi('uçan kart kalkar', await p.var_('.kart-ucan'), 0);
	await p.bas('[data-t2=kc]'); await bekle(p); await cek(-140, 0); await p.ilerlet(300);
	iyi('sola: unuttum', (await kd(p))['**İşin** birimi']?.b, 0);
	await p.close();

	/* bozuk ve eski kayıt, silinmiş not, süzgeç */
	p = await ac({ araclar: ['kart'], zaman: '2027-01-01T12:00:00+03:00', veri: { kq: 1, kd: { 'Kuvvetin birimi': { b: 2, d: '2027-01-05', t: '2027-01-01', s: 1 }, 'Basıncın birimi': null, 'Sodyumun simgesi': { b: 7 }, silinmis: { b: 3, d: '2027-01-02', t: '2027-01-01', s: 1 } } } }); await notla(p);
	iyi('ana ekran kartı', await p.yazi('.wd[data-k=kart]'), '4 kart bugün İşin birimi'); await p.git('arac:kart');
	iyi('silinmiş kart sayılmaz', [await p.yazi('.kart-gun>b'), await p.yazi('.kart-kl')], ['1 / 5', 'Yeni 4 1 gün 0 3 gün 1 7 gün 0 16 gün 0 35 gün 0']);
	iyi('süzgeç sayıları', await p.evaluate(() => [...document.querySelectorAll('.kart-sz button')].map((e) => e.innerText.replace(/\s+/g, ' '))), ['Hepsi 4', 'Fizik 2', 'Kimya 2']);
	await p.close();

	/* QR: kod doğru, parola saklanmaz */
	p = await ac({ araclar: ['qr'], hareket: true }); await notla(p, {}); await p.git('arac:qr'); await bekle(p);
	iyi('boşken iş düğmesi yok', [await p.var_('.kart-qi button'), await p.duzgun()], [0, []]);
	for (const t of ['https://example.com', 'https://example.com/a', 'https://example.com/uzun/bir/yol?ğüş=1&b=2', 'x']) { await p.yaz('[data-fm="@qr"]', t); await bekle(p, 60); iyi('geçişte de doğru kareler: ' + t.slice(8, 24), (await kare(p))[0], (await matrisi(t))[0]); await bekle(p, 420); iyi('kod: ' + t.slice(8, 24), [await kare(p), await p.var_('.kart-qr svg')], [await matrisi(t), 1]); }
	await p.yaz('[data-fm="@qr"]', 'example.com/a'); await p.bas('[data-t2=qhttp]'); iyi('https eklenir', [await p.evaluate(() => document.querySelector('[data-fm="@qr"]').value), await p.yazi('.kart-qn'), await kare(p)], ['https://example.com/a', 'Okutunca example.com açılır', await matrisi('https://example.com/a')]);
	iyi('beyaz zemin, siyah kare, dört karelik kenar', await p.evaluate(() => { const [a, b] = document.querySelectorAll('.kart-qr svg path'), s = getComputedStyle(b); return [getComputedStyle(a).fill, s.fill, s.opacity, a.getAttribute('d').startsWith('M0 0h')]; }), ['rgb(255, 255, 255)', 'rgb(0, 0, 0)', '1', true]);
	await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async (q) => { globalThis.PAY = [q.files[0].name, q.files[0].type, q.files[0].size > 1000]; }; }); await p.yaz('[data-fm="@qr"]', 'https://example.com/b');
	await p.bas('[data-t2=qpay]'); iyi('paylaş', await p.evaluate(() => globalThis.PAY), ['QR example.com.png', 'image/png', true]);
	await p.bas('[data-t2=qkas]'); iyi('kasaya kaydet', [await p.evaluate(() => Object.entries(O.app.vault.ikili).map(([k, v]) => [k, v.slice(1, 4)])), await p.yazi('.kart-qi')], [[['Ekler/QR example.com.png', [80, 78, 71]]], 'Paylaş Resmi aç']);
	iyi('kaydedilen resim açılıp görülüyor', await p.evaluate(async () => { const i = new Image(); i.src = URL.createObjectURL(new Blob([new Uint8Array(Object.values(O.app.vault.ikili)[0])], { type: 'image/png' })); await i.decode(); return i.naturalWidth === i.naturalHeight && i.naturalWidth > 700; }));
	await p.bas('.kart-qr'); await bekle(p); iyi('tam ekran', await p.evaluate(() => { const r = document.querySelector('.kart-tam>div').getBoundingClientRect(); return [getComputedStyle(document.querySelector('.kart-tam')).backgroundColor, r.width > 370, r.right <= innerWidth && r.left >= 0]; }), ['rgb(255, 255, 255)', true, true]);
	await p.keyboard.press('Escape'); await bekle(p); iyi('Escape yalnız büyük kodu kapatır', [await p.var_('.kart-tam'), await p.var_('.c.s')], [0, 1]);
	await p.bas('[data-t2=qt][data-a2="1"]'); await p.yaz('[data-qrf=ad]', 'Ev;"ağı"'); await p.yaz('[data-qrf=p]', 'cok:gizli\\1'); await bekle(p);
	iyi('Wi-Fi kodu', [await kare(p), await p.yazi('.kart-qn')], [await matrisi('WIFI:T:WPA;S:Ev\\;\\"ağı\\";P:cok\\:gizli\\\\1;;'), 'Okutan Ev;"ağı" ağına bağlanır']);
	iyi('Wi-Fi adı ve parolası saklanmaz', await p.ilerlet(1500).then(async () => { const t = JSON.stringify([await p.ayar(), await p.depo(), await p.evaluate(() => [...O.app.vault.d.values()])]); return ['gizli', 'Ev;'].map((q) => t.includes(q)); }), [false, false]);
	await p.yaz('[data-qrf=p]', 'kisa'); iyi('kısa parola uyarısı', await p.yazi('.kart-qn'), 'Wi-Fi parolası en az 8 karakterdir');
	await p.yaz('[data-qrf=p]', ''); await bekle(p); iyi('parolasız ağ', await kare(p), await matrisi('WIFI:T:nopass;S:Ev\\;\\"ağı\\";;')); iyi('düzgün', await p.duzgun(), []);
	await p.bas('[data-t2=qt][data-a2="0"]'); await p.yaz('[data-fm="@qr"]', 'a'.repeat(3000)); await p.ilerlet(400); iyi('sığmayan yazı', [await p.yazi('.kart-qn'), await p.var_('.kart-qi button')], ['Bu yazı QR koda sığmaz.', 0]);
	await p.close();

	/* boylar ve İngilizce */
	const KD = { 'Kuvvetin birimi': { b: 2, d: '2027-01-05', t: '2027-01-01', s: 1 } };
	for (const [en, boy, dil] of [[320, 568, 'tr'], [852, 393, 'tr'], [1280, 800, 'en'], [320, 568, 'en']]) {
		p = await ac({ en, boy, dil, araclar: ['kart', 'qr'], yerlesim: [['kart', 's'], ['qr', 's']], zaman: '2027-01-01T12:00:00+03:00', veri: { kd: KD, qr: 'https://example.com/' + 'uzun'.repeat(20) } }); await notla(p); const s = [await p.duzgun()], y = [await p.yazi('.gr')];
		await p.git('arac:kart'); s.push(await p.duzgun()); y.push(await p.yazi()); await p.bas('[data-t2=kc]'); iyi('çevirince düğmeler görünür', await p.evaluate(() => document.querySelector('.kart-dg').getBoundingClientRect().bottom <= document.querySelector('.ci').getBoundingClientRect().bottom)); await p.bas('[data-t2=ksor]'); s.push(await p.duzgun()); y.push(await p.yazi()); await p.bas('[data-t2=ksv]'); await p.bas('[data-t2=kyn]'); s.push(await p.duzgun()); y.push(await p.yazi());
		await p.git('arac:qr'); s.push(await p.duzgun()); y.push(await p.yazi()); await p.bas('[data-t2=qt][data-a2="1"]'); await p.yaz('[data-qrf=ad]', 'Office'); s.push(await p.duzgun()); y.push(await p.yazi()); await p.bas('.kart-qr'); s.push(await p.evaluate(() => { const e = document.querySelector('.kart-tam'), r = e.firstChild.getBoundingClientRect(); return r.width > 200 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth ? [] : ['büyük kod sığmıyor']; }));
		iyi(`${en}x${boy} ${dil}`, s.flat(), []);
		if (dil === 'en') iyi('Türkçe kalmadı', y.join(' ').replace(/Kuvvetin birimi|İşin birimi|Basıncın birimi|uzunsoru\w*|Fizik|Kimya|Sodyumun simgesi/g, '').match(/\S*[çğışöüÇĞİŞÖÜ]\S*/g), null);
		await p.close();
	}
}, 58000);
