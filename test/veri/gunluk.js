/* Alışkanlık ve harcama denemeleri için uydurma günlük notlar. Hep aynı çıkar: gün sayısından türetilir. n: kaç gün önce.
 * Eski sürümlerin biçimleri de var: noktalı tutar, "TL" yerine ₺, birimsiz satır, öteki dilin başlığı. */
globalThis.GUNLUK_NOT = (n, bugun = '') => {
	const g = (n * 7 + (n % 5) * 3) % 11, ali = [n < 13 && n !== 0 ? 1 : g % 4 !== 1, n % 7 !== 3 && g % 3 !== 0, g % 5 < 2], ad = ['Su iç', 'Kitap oku', 'Yürüyüş'], h = [];
	if (g % 4 !== 2) h.push(`- Market: ${140 + g * 37}${n % 3 ? ' TL' : ',50 ₺'}`);
	if (n % 2) h.push(`- ${n % 4 === 1 ? 'Kahve' : 'kahve'}: ${70 + (n % 4) * 15}`);
	if (n % 5 === 1) h.push('- Akşam yemeği: 420 TL');
	if (n % 9 === 4) h.push('- Ulaşım: 200 TL');
	if (n % 30 === 12) h.push('- Elektrik faturası: 1.140,75 TL');
	const m = [4, 3, 5, 4, 2, 4, 5, 3, 4, 4, 1, 3, 4, 5][n % 14], ruh = n && n % 6 !== 5 ? `---\nmood: ${m}\n---\n` : '';
	return `${ruh}${bugun}\n${h.length ? `## ${n % 10 === 9 ? 'Spending' : 'Harcama'}\n${h.join('\n')}\n\n` : ''}## Alışkanlık\n${ad.map((a, i) => (n || i === 0 ? `- [${ali[i] ? 'x' : ' '}] ${a}` : '')).filter(Boolean).join('\n')}\n`;
};
