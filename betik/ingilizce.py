#!/usr/bin/env python3
"""Sözlüğün çevrimdışı İngilizce-Türkçe listesini (src/veri/ingilizce.txt) yeniden üretir.

Kaynak: WikDict, https://www.wikdict.com (Wiktionary'den DBnary ile). Lisans: CC BY-SA 4.0. Üretilen dosya da aynı lisanstadır, NOTICE.md'de yazar.
  https://download.wikdict.com/dictionaries/sqlite/2/en-tr.sqlite3
  https://download.wikdict.com/dictionaries/sqlite/2/tr-en.sqlite3
Kullanımı: python3 betik/ingilizce.py en-tr.sqlite3 tr-en.sqlite3

İki dosya birleştirilir: bir çiftin ağırlığı iki yöndeki puanlarının toplamıdır, sıralama iki yönde de ondan çıkar
(tr-en tek başına zayıf: koşmak için yalnız "ride" der, "run" en-tr'den gelir).
Puanı düşük çiftler (WikDict'in başka dillerden çıkarsadıkları) çoğunlukla yanlıştır; iki dosyada birden geçmiyorsa ve sözcüğün daha iyisi varsa atılır.

Dosya: önce İngilizce, "=" satırından sonra Türkçe başlıklar; her bölüm küçük harfli anahtara göre sıralı (ikili arama için).
  başlık <TAB> yaygınlık 0-9 (yalnız İngilizcede) <TAB> tür harfi + karşılıklar, "|" ile, en iyisi önce <TAB> öbür tür…
"""
import re
import sqlite3
import sys
from collections import defaultdict
from pathlib import Path

# n isim, a sıfat, v fiil, d zarf, p zamir, e edat, b bağlaç, u ünlem, s sayı, o özel ad, k kalıp söz, "-" türü bilinmiyor
TUR = {
    'Noun': 'n', 'Adjective': 'a', 'Verb': 'v', 'Adverb': 'd', 'Pronoun': 'p', 'Preposition': 'e', 'Postposition': 'e', 'Conjunction': 'b', 'Interjection': 'u',
    'Numeral': 's', 'Number': 's', 'Proper_noun': 'o', 'Phrase': 'k', 'Prepositional_phrase': 'k', 'Proverb': 'k', 'Determiner': 'a', 'Article': 'a', 'Particle': 'd',
    'Ad': 'n', 'İsim': 'n', 'Ön_ad': 'a', 'Eylem': 'v', 'Belirteç': 'd', 'Adıl': 'p', 'Edat': 'e', 'Bağlaç': 'b', 'Ünlem': 'u', 'Özel_ad': 'o', 'Deyim': 'k', 'İfade': 'k', 'Atasözü': 'k', 'Kısaltma': 'n',
}
ATLA = {'Suffix', 'Prefix', 'Symbol', 'Son_ek'}
SIRA = 'nvadpebusko-'
EN_COK, BOY = 6, 34
IYI, YETER = 10, 2.5
# Kaynakta düşük puanla duran, elle bakılıp doğru bulunan çiftler. Kaynakta olmayan çift eklenmez.
ONAY = {
    'attract': ['çekmek'], 'away': ['uzak'], 'downstairs': ['aşağı'], 'indeed': ['gerçekten', 'elbette'], 'lovely': ['şahane'], 'may': ['belki'],
    'suppose': ['varsaymak'], 'thorough': ['titiz'], 'upstairs': ['yukarıda'],
}
# Kaynağın açık yanlışları: atılır.
RET = {('is', 'yok'), ('are', 'yok'), ('tiny', 'endearing'), ('frozen', 'donmamış'), ('influence', 'influencer'), ('the fuck', 'bok'), *(('contiguous', q) for q in ('ekmek', 'elma', 'kitap', 'lütfen'))}
# Her yönde başa alınacaklar: kaynakta eşit puanlı, günlük kullanımda biri önde.
ONCE = {('date', 'tarih'), ('appointment', 'randevu'), ('language', 'dil'), ('film', 'film'), ('record', 'kayıt')}
# Başka karşılığı olan sözcükte kaba karşılık gösterilmez (fruit, bone…).
KABA = {'ibne', 'sikişmek', 'sikmek', 'sik', 'yarak', 'am', 'amcık', 'göt', 'orospu', 'kahpe', 'piç', 'taşak', 'puşt', 'kaltak', 'sürtük', 'düzüşmek', 'bok', 'sıçmak'}
KABA_EN = {'fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'faggot', 'fag', 'nigger', 'asshole', 'motherfucker', 'dick', 'cock', 'pussy', 'cum', 'screw', 'arse', 'tits', 'twat', 'wank', 'piss', 'crap', 'negro', 'nigga', 'bastard'}
# WikDict'in önem ölçüsünün eşikleri: 0 seyrek, 9 çok bilinen
YAYGIN = (.1, .25, .4, .55, .7, .9, 1.15, 1.5, 2)


MASTAR, MASTAR_DEGIL = re.compile(r'\w{2}m[ae]k$'), {'yemek', 'ekmek', 'ırmak', 'parmak', 'çakmak', 'kaymak', 'yamak', 'damak', 'tokmak', 'basamak', 'kaçamak', 'ahmak', 'başparmak', 'çomak'}


def kucuk(s, dil):
    return (s.replace('İ', 'i').replace('I', 'ı') if dil == 'tr' else s).lower()


def temiz(s):
    """Başlık ya da karşılık olarak basılabilir mi; değilse ''. "hem... hem..." ve "her ikisi (de)" olağan yazıma çevrilir, "-den" gibi ekler kalır."""
    s = re.sub(r'\s+', ' ', re.sub(r'\s*(?:\.\.\.|…)', ' …', re.sub(r'\((de|da)\)', r'\1', s or ''))).strip().replace('’', "'")
    if not s or len(s) > BOY or s.count(' ') > 3 or re.search(r'[()\[\]{}<>|=*/\\"“”:;!?_&+#%.\d]|ð|þ|ý|^-$|-$|[^\x20-\u024f…]', s):
        return ''
    return s


def oku(yol):
    d = sqlite3.connect(f'file:{yol}?mode=ro', uri=True)
    onem, ilk = {}, {}
    for bas, liste, o in d.execute('select written_rep, trans_list, rel_importance from simple_translation'):
        b = temiz(bas)
        if b:
            onem[b] = max(onem.get(b, 0), o or 0)
            ilk[b] = [q for p in (liste or '').split(' | ') for q in ayir(p)]
    satir = []
    for madde, bas, liste, puan in d.execute('select lexentry, written_rep, trans_list, score from translation order by rowid'):
        ad = madde.split('/', 1)[1].split('__')[1] if madde else ''
        b = temiz(bas)
        if b and ad not in ATLA:
            satir.append((b, TUR[ad] if ad else '-', [q for p in (liste or '').split(' | ') for q in ayir(p)], float(puan or 0)))
    return satir, onem, ilk


def ayir(p):
    """"etkinlik, eğlence" iki karşılıktır."""
    return [q for q in map(temiz, p.split(', ') if p.count(',') < 3 else []) if q]


class Yon:
    """Bir dosya: (başlık, karşılık) -> tür -> ağırlık. Aynı karşılığın başka anlamlarda da geçmesi az eklenir."""
    def __init__(self, yol):
        satir, self.onem, self.ilk = oku(yol)
        p = defaultdict(lambda: defaultdict(list))
        self.puan = defaultdict(float)
        for b, tur, liste, puan in satir:
            for i, q in enumerate(liste):
                p[b, q][tur].append(puan * (1 - .08 * min(i, 5)))
                self.puan[b, q] = max(self.puan[b, q], puan)
        self.w = {c: {k: max(l) + .15 * min(sum(l) - max(l), 400) for k, l in d.items()} for c, d in p.items()}

    def sira(self, b, q):
        l = self.ilk.get(b, [])
        return (45, 28, 14, 6)[l.index(q)] if q in l[:4] else 0


def main(entr, tren):
    E, T = Yon(entr), Yon(tren)
    ciftler = {(e, t) for e, t in E.w} | {(e, t) for t, e in T.w}
    # İngilizcenin türü kaynakta en güvenilir olanıdır
    bilinen = defaultdict(set)
    for (e, _), d in E.w.items():
        bilinen[e] |= d.keys() - {'-'}

    def turler(e, t):
        """Çiftin türleri ve en-tr ağırlığı. Yalnız ters dosyada geçende oradaki ad, o da yoksa mastar eki."""
        mastar = bool(MASTAR.search(t)) and t not in MASTAR_DEGIL
        d = {k: w for k, w in E.w.get((e, t), {}).items() if k != '-'}
        if d:
            if mastar and len(d) > 1:
                d = {k: w for k, w in d.items() if k not in 'na'} or d
            m = max(d.values())
            return {k: w for k, w in d.items() if w >= m * .25}
        w = E.w.get((e, t), {}).get('-', 0)
        d = {k: x for k, x in T.w.get((t, e), {}).items() if k != '-'}
        k = 'v' if mastar else max(d, key=d.get) if d else ''
        if len(bilinen[e]) == 1 and (not k or k in 'na'):
            k = next(iter(bilinen[e]))
        return {k or '-': w}

    cift = {}
    for e, t in ciftler:
        a, b = E.puan.get((e, t), -1), T.puan.get((t, e), -1)
        iki = a >= 0 and b >= 0
        g = 2 if iki or max(a, b) >= IYI or t in ONAY.get(e, ()) else 1 if max(a, b) >= YETER else 0
        ts = turler(e, t)
        # özel adın aynısı bilgi vermez (Euripides = Euripides)
        if g and (e, t) not in RET and not (set(ts) <= {'o', '-'} and e == t):
            cift[e, t] = ts, sum(T.w.get((t, e), {}).values()), 25 * iki, g
    enVar, trVar = {e for (e, _), c in cift.items() if c[3] == 2}, {t for (_, t), c in cift.items() if c[3] == 2}
    en, tr = defaultdict(lambda: defaultdict(list)), defaultdict(lambda: defaultdict(list))
    for (e, t), (ts, ters, iki, g) in cift.items():
        if g == 2 or e not in enVar:
            for i, (k, w) in enumerate(sorted(ts.items(), key=lambda x: -x[1])):
                en[e][k].append((w + 1 + (ters * .45 + E.sira(e, t) + iki if not i else 0) + 200 * ((e, t) in ONCE), t))
        if g == 2 or t not in trVar:
            k, w = max(ts.items(), key=lambda x: x[1])
            tr[t][k].append((w * .9 + ters + T.sira(t, e) + E.sira(e, t) + iki, e))
    # sözcüğün başlıca karşılığı başkaysa geriye düşer: fly "gitmek" de demektir ama önce "uçmak"tır
    enPay = defaultdict(float)
    for e, d in en.items():
        ust = max(w for l in d.values() for w, _ in l)
        for l in d.values():
            for w, t in l:
                enPay[e, t] = max(enPay[e, t], w / ust)
    for t, d in tr.items():
        for k, l in d.items():
            d[k] = [(w * (.35 + .65 * enPay.get((e, t), .6)) * (1 if e in bilinen and bilinen[e] else .6) + 14 * E.onem.get(e, 0) + 200 * ((e, t) in ONCE), e) for w, e in l]

    def yaz(d, dil, onem):
        satir, obur = [], 'en' if dil == 'tr' else 'tr'
        for b, g in d.items():
            kar = []
            for k, l in g.items():
                l, tek, gor = sorted(set(l), key=lambda x: (-x[0], len(x[1]), x[1])), [], set()
                # "deadline = deadline" belirgin önde değilse sona kalır; Türkçeden İngilizceye başka karşılık varsa yazılmaz
                ayni = [x for x in l if x[1].lower() == b.lower()]
                l = [x for x in l if x not in ayni]
                if ayni and not l:
                    l = ayni
                elif ayni and dil == 'en':
                    l = ayni + l if ayni[0][0] > 1.35 * l[0][0] else l + ayni
                if dil == 'en' and k in 'vn':
                    # fiilin karşılığı fiil, ismin karşılığı isimdir; uyanı varsa uymayan atılır
                    uyan = [x for x in l if bool(MASTAR.search(x[1]) and (k == 'v' or x[1].split()[-1] not in MASTAR_DEGIL)) == (k == 'v')]
                    l = uyan or l
                if b.lower() not in KABA | KABA_EN:
                    l = [x for x in l if x[1].lower() not in KABA | KABA_EN] or l
                for w, q in l:
                    a = kucuk(q, obur)
                    if a not in gor and w >= l[0][0] * .2:
                        gor.add(a)
                        tek.append(q)
                kar.append((l[0][0], k, tek[:EN_COK]))
            # türü bilinmeyen karşılık zaten türlü bir kümede varsa yazılmaz
            var = {q for _, k, l in kar if k != '-' for q in l}
            kar = [(w, k, [q for q in l if k != '-' or q not in var]) for w, k, l in kar]
            ust = max(w for w, _, _ in kar)
            kar = sorted((x for x in kar if x[2] and x[0] >= ust * .18), key=lambda x: (-x[0] * (1 if x[1] in 'nvad' else .8), SIRA.index(x[1])))
            # Türkçe başlığın önemi yalnız ters yönden geldiyse bilinmez: karşılıklarınınkinden kestirilir, dosyaya yazılmaz
            o = 0 if b.lower() in KABA_EN else onem.get(b, 0) or (dil == 'tr' and max(E.onem.get(q, 0) for _, _, l in kar for q in l) * .6)
            satir.append((kucuk(b, dil), b, sum(o >= x for x in YAYGIN), kar))
        return sorted(satir, key=lambda x: x[:2])
    return yaz(en, 'en', E.onem), yaz(tr, 'tr', T.onem)


def sec(l, yay):
    """Ansiklopedik özel adlar ve seyrek uzun söz öbekleri yer tutar, sözlükte aranmaz."""
    o = []
    for a, b, y, kar in l:
        ozel = b[0].isupper() and all(k in 'o-' for _, k, _ in kar)
        if (ozel and y < 4) or (b.count(' ') > 1 and y < 1):
            continue
        o.append(f'{b}\t' + (f'{y}\t' if yay else '') + '\t'.join(k + '|'.join(q) for _, k, q in kar))
    return o


if __name__ == '__main__':
    a, b = main(*sys.argv[1:3])
    a, b = sec(a, True), sec(b, False)
    hedef = Path(__file__).resolve().parent.parent / 'src' / 'veri' / 'ingilizce.txt'
    hedef.write_text('\n'.join([*a, '=', *b]) + '\n', encoding='utf-8')
    print(len(a), 'İngilizce,', len(b), 'Türkçe başlık,', hedef.stat().st_size // 1024, 'KB')
