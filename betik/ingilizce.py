#!/usr/bin/env python3
"""Sözlüğün çevrimdışı İngilizce-Türkçe listesini (src/veri/ingilizce.txt) yeniden üretir.

Kaynak: WikDict, https://www.wikdict.com (Wiktionary'den DBnary ile). Lisans: CC BY-SA 4.0. Üretilen dosya da aynı lisanstadır, NOTICE.md'de yazar.
  https://download.wikdict.com/dictionaries/sqlite/2/en-tr.sqlite3
  https://download.wikdict.com/dictionaries/sqlite/2/tr-en.sqlite3
Doğrulama için, üretilen dosyaya girmezler:
  https://sozluk.gov.tr/autocomplete.json   TDK'nin madde başları: yazım ve "gerçekten Türkçe mi"
  pip install wordfreq                      sözcük sıklığı (CC BY-SA 4.0): eşit puanlılarda günlük olan öne
Kullanımı: python3 betik/ingilizce.py en-tr.sqlite3 tr-en.sqlite3 autocomplete.json

İki dosya birleştirilir. İngilizceden Türkçeye sıra en-tr dosyasınındır; tr-en yalnız orada olmayanı ekler (telefon → phone).
Türkçeden İngilizceye iki yönün puanı toplanır: tr-en tek başına zayıftır, koşmak için yalnız "ride" der, "run" en-tr'den gelir.
Puanı düşük çiftler (WikDict'in başka dillerden çıkarsadıkları) çoğunlukla yanlıştır; iki dosyada birden geçmiyorsa ve sözcüğün daha iyisi varsa atılır.

Dosya: önce İngilizce, "=" satırından sonra Türkçe başlıklar; her bölüm küçük harfli anahtara göre sıralı (ikili arama için); Türkçede anahtar şapkasızdır.
  başlık <TAB> yaygınlık 0-9 (yalnız İngilizcede) <TAB> tür harfi + karşılıklar, "|" ile, en iyisi önce <TAB> öbür tür…
"""
import json
import re
import sqlite3
import sys
from collections import defaultdict
from functools import cache
from math import log10
from pathlib import Path

from wordfreq import word_frequency, zipf_frequency

# n isim, a sıfat, v fiil, d zarf, p zamir, e edat, b bağlaç, u ünlem, s sayı, o özel ad, k kalıp söz, "-" türü bilinmiyor
TUR = {
    'Noun': 'n', 'Adjective': 'a', 'Verb': 'v', 'Adverb': 'd', 'Pronoun': 'p', 'Preposition': 'e', 'Postposition': 'e', 'Conjunction': 'b', 'Interjection': 'u',
    'Numeral': 's', 'Number': 's', 'Proper_noun': 'o', 'Phrase': 'k', 'Prepositional_phrase': 'k', 'Proverb': 'k', 'Determiner': 'a', 'Article': 'a', 'Particle': 'd',
    'Ad': 'n', 'İsim': 'n', 'Ön_ad': 'a', 'Eylem': 'v', 'Belirteç': 'd', 'Adıl': 'p', 'Edat': 'e', 'Bağlaç': 'b', 'Ünlem': 'u', 'Özel_ad': 'o', 'Deyim': 'k', 'İfade': 'k', 'Atasözü': 'k', 'Kısaltma': 'n',
}
ATLA = {'Suffix', 'Prefix', 'Symbol', 'Son_ek'}
EN_COK, BOY = 6, 34
IYI, YETER = 10, 2.5
# Kaynakta düşük puanla duran, elle bakılıp doğru bulunan çiftler. Kaynakta hiç olmayanlar ingilizce_ek.txt dosyasındadır.
ONAY = {
    'attract': ['çekmek'], 'away': ['uzak'], 'downstairs': ['aşağı'], 'indeed': ['gerçekten', 'elbette'], 'lovely': ['şahane'],
    'suppose': ['varsaymak'], 'thorough': ['titiz'], 'upstairs': ['yukarıda'],
}
# Kaynağın açık yanlışları: atılır. İngilizcesi: Türkçeleri.
RET = {(e, t) for e, l in {
    'is': 'yok', 'are': 'yok', 'tiny': 'endearing', 'frozen': 'donmamış', 'influence': 'influencer', 'the fuck': 'bok', 'contiguous': 'ekmek|elma|kitap|lütfen', 'kitchen': 'kan', 'snow': 'karınca', 'last': 'lorta',
    'hospital': 'sayrılarevi', 'nurse': 'tıp bacısı', 'travel': 'etmek|yapmak', 'shoot': 'etmek', 'run': 'corum', 'dark': 'Arap', 'no': 'vowel harmony|mi|mı|mu|mü', 'do': 'mi|mı|mu|mü', 'once': 'mı', 'still': 'hala', 'woman': 'karı|avrat',
    'entirely': 'üstünde|üzerinde', 'thoroughly': 'üstünde|üzerinde', 'roll': 'rol yapmak', 'profit': 'kar', 'hire': 'kâr', 'recording': 'fotoğraf', 'covering': 'örtmeme', 'facility': 'kolay', 'bitch': 'deneme', 'fraud': 'yol', 'attitude': 'yol',
    'intransitive': 'lazım', 'perfekt': 'ayna', 'holy': 'ay', 'saint': 'ay', 'oops': 'ay', 'scoundrel': 'köpek', 'margin': 'kar', 'oesophagus': 'yemak', 'irresponsible': 'olmayan', 'suitable': 'olacak', 'archieving': 'arşivleme', 'alfabetical order': 'alfabe sırası',
    'astract number': 'soyut sayı', 'award digresio': 'ara söz', 'natural science naturvetenskap': 'tabii bilim', 'multiphasic pilul': 'multifazik hap', 'be consummed': 'tüketilmek', 'written examation': 'yazılı sınav',
}.items() for t in l.split('|')}
EK = []
for _s in (Path(__file__).resolve().parent / 'ingilizce_ek.txt').read_text(encoding='utf-8').splitlines():
    if _s and _s[0] != '#':
        _e, _k, _l = _s.split('\t')
        if _e[0] == '-':
            RET |= {(_e[1:], t) for t in _l.split('|')}
        else:
            EK.append((_e, _k, _l.split('|')))
# Her iki yönde başa alınacaklar: kaynakta puanı yakın ya da geride, günlük kullanımda önde.
ONCE = {
    ('date', 'tarih'), ('appointment', 'randevu'), ('language', 'dil'), ('film', 'film'), ('record', 'kayıt'), ('black', 'siyah'), ('policy', 'politika'), ('charge', 'ücret'), ('kid', 'çocuk'), ('credit', 'kredi'), ('rock', 'kaya'),
    ('course', 'ders'), ('change', 'değişim'), ('coach', 'antrenör'), ('apply', 'başvurmak'), ('affect', 'etkilemek'), ('bishop', 'piskopos'), ('scale', 'ölçek'), ('argument', 'tartışma'), ('nervous', 'sinirli'), ('relation', 'ilgi'),
    ('attitude', 'tutum'), ('struggle', 'mücadele'), ('coup', 'darbe'), ('team', 'takım'), ('more', 'daha'), ('must', '-malı'), ('judge', 'hâkim'), ('magnetic', 'manyetik'), ('deadline', 'mühlet'), ('meal', 'yemek'), ('amber', 'kehribar'), ('various', 'çeşitli'), ('must', '-meli'),
}
# Başka karşılığı olan sözcükte kaba karşılık gösterilmez (fruit, bone…).
KABA = {'ibne', 'sikişmek', 'sikmek', 'sik', 'yarak', 'am', 'amcık', 'göt', 'orospu', 'kahpe', 'piç', 'taşak', 'puşt', 'kaltak', 'sürtük', 'düzüşmek', 'bok', 'sıçmak', 'çıfıt', 'zenci', 'homo', 'ablacı', 'sevici', 'cıvır', 'gacı'}
KABA_EN = {'fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'faggot', 'fag', 'nigger', 'asshole', 'motherfucker', 'dick', 'cock', 'pussy', 'cum', 'screw', 'arse', 'tits', 'twat', 'wank', 'piss', 'crap', 'negro', 'nigga', 'bastard'}
# Günlük kullanımda önce gelen tür, kaynağın ilk saydığı değilse.
TUR_ONCE = {'both': 'a', 'başka': 'a', 'benzer': 'a', 'dış': 'a', 'novel': 'n', 'down': 'd', 'mine': 'p', 'cut': 'v', 'figure': 'n', 'cool': 'a'}
# TDK'nin yazımı yaygın olandan başkaysa: karşılıkta TDK'ninki yazılır, arayan ikisini de bulur.
YAZIM = {'hükümet': 'hükûmet'}
# WikDict'in önem ölçüsünün eşikleri: 0 seyrek, 9 çok bilinen
YAYGIN = (.1, .25, .4, .55, .7, .9, 1.15, 1.5, 2)
# "\w{2}mak" ile biten ama fiil olmayanlar
MASTAR, MASTAR_DEGIL = re.compile(r'\w{2}m[ae]k$'), {'yemek', 'ekmek', 'ırmak', 'parmak', 'çakmak', 'kaymak', 'yamak', 'damak', 'tokmak', 'basamak', 'kaçamak', 'ahmak', 'başparmak', 'çomak', 'mercimek', 'hamak', 'sumak', 'ilmek', 'yumak', 'tutamak', 'başyemek', 'buzkaymak', 'oymak'}


def kucuk(s, dil):
    return (s.replace('İ', 'i').replace('I', 'ı') if dil == 'tr' else s).lower()


def temiz(s):
    """Başlık ya da karşılık olarak basılabilir mi; değilse ''. "hem... hem..." ve "her ikisi (de)" olağan yazıma çevrilir, "-den" gibi ekler kalır."""
    s = re.sub(r'\s+', ' ', re.sub(r'\s*(?:\.\.\.|…)', ' …', re.sub(r'\((de|da)\)', r'\1', s or ''))).strip().replace('’', "'")
    if not s or len(s) > BOY or s.count(' ') > 3 or re.search(r'[()\[\]{}<>|=*/\\"“”:;!?_&+#%.\d]|ð|þ|ý|^-$|-$|[^\x20-\u024f…]', s):
        return ''
    return s


def duz(s):
    """Şapkasız, küçük harfli."""
    return kucuk(s, 'tr').translate(str.maketrans('âîû', 'aiu'))


def harfsiz(s):
    return duz(s).translate(str.maketrans('çğıöşü', 'cgiosu'))


class Tdk:
    """TDK'nin madde başı listesi: bir karşılık gerçekten Türkçe mi, şapkalı mı yazılır. Listenin kendisi üretilen dosyaya girmez."""
    def __init__(self, yol):
        self.bicim = defaultdict(set)
        for q in json.loads(Path(yol).read_text(encoding='utf-8')):
            self.bicim[duz(q['madde']).strip()].add(kucuk(q['madde'], 'tr').strip())

    def yazim(self, s):
        """dükkan, rüzgar: TDK'de yalnız şapkalısı varsa o yazılır (dükkân). hala ile hâlâ ayrı sözcüktür, değişmez."""
        s = YAZIM.get(s, s)
        b = self.bicim.get(duz(s), ())
        if len(b) != 1 or kucuk(s, 'tr') in b:
            return s
        t = next(iter(b))
        return t if len(t) == len(s) and s[0].islower() else s

    def var(self, t):
        return duz(t) in self.bicim


def oku(yol, baslik, karsilik):
    """baslik, karsilik: yazıyı temizleyen işlevler; boş dönen atılır."""
    d = sqlite3.connect(f'file:{yol}?mode=ro', uri=True)
    # "etkinlik, eğlence" iki karşılıktır
    ayir = lambda l: [q for p in (l or '').split(' | ') for q in map(karsilik, p.split(', ') if p.count(',') < 3 else []) if q]
    onem, ilk = {}, {}
    for bas, liste, o in d.execute('select written_rep, trans_list, rel_importance from simple_translation'):
        b = baslik(bas)
        if b:
            onem[b] = max(onem.get(b, 0), o or 0)
            ilk.setdefault(b, []).extend(ayir(liste))
    satir = []
    for madde, bas, anlam, liste, puan in d.execute('select lexentry, written_rep, sense, trans_list, score from translation order by rowid'):
        ad = madde.split('/', 1)[1].split('__')[1] if madde else ''
        b = baslik(bas)
        if b and ad not in ATLA:
            # work, race: kaynak fiil anlamlarını da isim altında tutar; tanımları "to …" diye başlar
            satir.append((b, 'v' if ad == 'Noun' and re.match(r'to |(?:in)?transitive:', anlam or '') else TUR[ad] if ad else '-', ayir(liste), float(puan or 0)))
    return satir, onem, ilk


class Yon:
    """Bir dosya: (başlık, karşılık) -> tür -> ağırlık. Aynı karşılığın başka anlamlarda da geçmesi az eklenir."""
    def __init__(self, *kaynak):
        satir, self.onem, self.ilk = oku(*kaynak)
        p = defaultdict(lambda: defaultdict(list))
        self.puan = defaultdict(float)
        for b, tur, liste, puan in satir:
            for i, q in enumerate(liste):
                p[b, q][tur].append(puan * (1 - .08 * min(i, 5)))
                self.puan[b, q] = max(self.puan[b, q], puan)
        self.w = {c: {k: max(l) + .15 * min(sum(l) - max(l), 400) for k, l in d.items()} for c, d in p.items()}
        self.tur = defaultdict(lambda: defaultdict(float))
        for (b, _), d in self.w.items():
            for k, w in d.items():
                if k != '-':
                    self.tur[b][k] = max(self.tur[b][k], w)

    def sira(self, b, q):
        l = self.ilk.get(b, [])
        return (45, 28, 14, 6)[l.index(q)] if q in l[:4] else 0


def mastar(t):
    s = t.split()[-1]
    return bool(MASTAR.search(s)) and s not in MASTAR_DEGIL


@cache
def sik(s, dil):
    """Sözcüğün yaygınlığı: wordfreq'in Zipf değeri, 0 listede yok, 3 seyrek, 7 çok sık. Mastar metinde çekimli geçer, ek ("-malı") ortalama sayılır."""
    if s[0] == '-' or '…' in s:
        return 5
    if dil == 'en' or not mastar(s):
        return zipf_frequency(s, dil)
    *on, kok = s[:-3].split()
    u = next((c for c in reversed(kok) if c in 'aeıioöuü'), 'e')
    v, g, d = {'a': 'ı', 'e': 'i', 'o': 'u', 'ö': 'ü'}.get(u, u), 'a' if u in 'aıou' else 'e', 't' if kok[-1] in 'çfhkpsşt' else 'd'
    yum = kok[:-1] + 'd' if kok in ('git', 'et', 'güt', 'tat', 'dit') else kok
    yor = (kok[:-1] if kok[-1] in 'aeıioöuü' else yum) + v + 'yor'
    bic = [kok + d + v, kok + 'm' + v + 'ş', kok + 'm' + g, yor, kok + 'mak', kok + 'mek', kok + d + v + 'm', kok + 'm' + g + 'k', kok + 's' + g] + [yum + q for q in ([] if kok[-1] in 'aeıioöuü' else [g + 'n', g + 'r', v + 'r', g + 'c' + g + 'k', v + 'p'])]
    f = sum(word_frequency(q, 'tr') for q in bic)
    z = log10(f) + 9 if f else 0
    return min([z, *(zipf_frequency(q, 'tr') for q in on)])


class Bilinen:
    """Karşılık gerçekten o dilde bir sözcük mü. Kaynakta yazım yanlışı (tamanından), lehçe (ısmalak) ve başka dilden sözcük (rápidamente) da durur."""
    def __init__(self, tdk, E):
        self.tdk = tdk
        self.bas = {b.lower() for b in E.tur}
        self.parca = {w for b in self.bas for w in re.split(r"[ '-]", b)}

    def tr(self, t):
        # söz öbeğinde ek almış sözcük de tanınır: alçıya almak
        ek = lambda w: ' ' in t and any(self.tdk.var(w[:-i]) for i in range(1, 5) if len(w) - i > 2)
        return t[0] in '-…' or self.tdk.var(t) or all(w == '…' or self.tdk.var(w) or sik(w, 'tr') or ek(w) for w in t.split())

    def en(self, e):
        a = e.lower()
        return a in self.bas or a.isascii() and all(w in self.parca or zipf_frequency(w, 'en') for w in re.split(r"[ '-]+", a) if w)

    def ayikla(self, l, dil):
        """l: (ağırlık, karşılık), iyisi önce. Bilineni varken bilinmeyen atılır. Türkçede aynı sözcüğün yazılışlarından biri kalır: "tarafindan" varken
        "tarafından", "hakim" varken "hâkim"; ağırlığı en iyisininkidir."""
        iyi, o = [x for x in l if getattr(self, dil)(x[1])] or l, {}
        if dil == 'en':
            return iyi
        for w, t in iyi:
            o.setdefault(harfsiz(t) if t[0] != '-' else t, []).append((w, t))
        cik = []
        for es in o.values():
            # TDK'de ayrı harflerle yazılanlar ayrı sözcüktür (ol, öl)
            for a in {duz(t) for _, t in es if self.tdk.var(t)} or {duz(es[0][1])}:
                ay = [x for x in es if duz(x[1]) == a]
                cik.append((max(w for w, t in es if duz(t) == a or not self.tdk.var(t)), max(ay, key=lambda x: (x[1] != duz(x[1]), x[0]))[1]))
        return sorted(cik, key=lambda x: (-x[0], len(x[1]), x[1]))


def main(entr, tren, tdk):
    tdk = Tdk(tdk)
    tr = lambda s: tdk.yazim(temiz(s))
    E, T = Yon(entr, temiz, tr), Yon(tren, tr, temiz)
    B = Bilinen(tdk, E)
    ciftler = sorted({*E.w, *((e, t) for t, e in T.w)})
    # Türkçenin türü: İngilizceden gelen karşılıklarında hangi türle geçtiği (kaynağın Türkçe maddelerinde "ayna" sıfat, "az" fiil yazar)
    trTur = defaultdict(lambda: defaultdict(float))
    for (e, t), d in E.w.items():
        for k, w in d.items():
            if k != '-':
                trTur[t][k] += w

    # fiil de olabilen İngilizce sözcükler; yalnız ters dosyadan bilinende isim eki taşıyan (removal) sayılmaz
    mas = {e for (e, t), p in E.puan.items() if MASTAR.search(t) and p >= YETER}
    fiil = {e for e, d in E.tur.items() if 'v' in d} | {e for t, e in T.w if mastar(t) and (e not in E.tur or e in mas) and not re.search('(?:[st]ion|ment|ness|ity|[ae]nce|ing|al|ism|ship)$', e)}

    def turler(e, t):
        """Çiftin türleri."""
        m = mastar(t)
        d = {k: w for k, w in E.w.get((e, t), {}).items() if k != '-'}
        if d:
            if m and not set(d) - set('na') and e in fiil:
                return {'v': max(d.values())}
            if set(E.tur[e]) == {'v'} and not MASTAR.search(t) and t[0] != '-' and e not in mas:
                # kaynak kimi sözcüğün bütününü fiil altında tutar: hero, kahraman
                tr = {**T.tur[t], **trTur[t], 'v': 0}
                return {max(sorted(tr), key=tr.get) if any(tr.values()) else 'n': d['v']}
            if m and len(d) > 1:
                d = {k: w for k, w in d.items() if k not in 'na'} or d
            ust = max(d.values())
            return {k: w for k, w in d.items() if w >= ust * .25}
        d = {k: x for k, x in T.w.get((t, e), {}).items() if k != '-'}
        w = max(d.values()) if d else 0
        if m:
            return {'v' if e in fiil or e not in E.tur else max(E.tur[e], key=E.tur[e].get): w}
        # yalnız ters dosyada: İngilizcesi yalnız sıfat ya da zarfsa onun türü (golden, altın: sıfat); değilse oradaki tür Türkçeye uyuyorsa o
        # (phone en-tr'de yalnız fiil, telefon isim: isim), uymuyorsa ortak türleri, o da yoksa Türkçeninki (kind, kibar: sıfat)
        k, en = max(d, key=d.get) if d else '', E.tur.get(e, {})
        ust = max(trTur[t].values(), default=0)
        tr = {q: x for q, x in trTur[t].items() if x >= ust * .2 and q != 'v'}
        enIyi = lambda l, o: max(sorted(l), key=o.get) if l else ''
        if k == 'v':
            k = ''
        if not en:
            k = k or enIyi(tr, tr)
        elif set(en) <= set('ad'):
            k = k if k in en else enIyi(en, en)
        elif tr and k not in tr and not (k == 'n' and re.search('m[ae]$', t)):
            k = enIyi(set(en) & set(tr) or tr, tr)
        elif not tr and k not in en:
            k = enIyi(set(en) - {'v'}, en) or k
        return {k or '-': w}

    cift = {}
    for e, t in ciftler:
        a, b = E.puan.get((e, t), -1), T.puan.get((t, e), -1)
        iki = a >= 0 and b >= 0
        g = 2 if iki or max(a, b) >= IYI or t in ONAY.get(e, ()) else 1 if max(a, b) >= YETER else 0
        ts = turler(e, t)
        if g and (e, t) not in RET and not re.search('[ğışİ]', e):
            cift[e, t] = ts, sum(T.w.get((t, e), {}).values()), 25 * iki, g
    enVar, trVar = {e for (e, _), c in cift.items() if c[3] == 2}, {t for (_, t), c in cift.items() if c[3] == 2}
    en, tr = defaultdict(lambda: defaultdict(list)), defaultdict(lambda: defaultdict(list))
    for (e, t), (ts, ters, iki, g) in cift.items():
        ileri = (e, t) in E.w and set(E.w[e, t]) != {'-'}
        if g == 2 or e not in enVar:
            arka = .7 * max(T.w.get((t, e), {'-': 0}).values())
            for k, w in ts.items():
                # sıra kaynağındır; ters dosyanın puanı geride başlar, seyrek sözcük geriler (büyük, ulu)
                p = max(w if ileri else 0, arka) * (1.08 if iki else 1) * (1 + .1 * (max(2.7, sik(t, 'tr')) - 5))
                en[e][k].append((p + 1 + 200 * ((e, t) in ONCE), t))
        if g == 2 or t not in trVar:
            k, w = max(ts.items(), key=lambda x: x[1])
            w = w if ileri else 0
            if k == 'v' and not MASTAR.search(t):
                # hero (kaynakta fiil), kahraman; cleaning, temizlik
                k = max([*'ndau', 'v'], key=lambda q: (q != 'v' and max(trTur[t].get(q, 0), T.tur[t].get(q, 0)), q == 'v'))
            tr[t]['v' if mastar(t) else k].append((w * .9 + ters + T.sira(t, e) + E.sira(e, t) + iki, e))
    # sözcüğün başlıca karşılığı başkaysa geriye düşer: fly "gitmek" de demektir ama önce "uçmak"tır
    enPay = defaultdict(float)
    for e, d in en.items():
        ust = max(w for l in d.values() for w, _ in l)
        for l in d.values():
            for w, t in l:
                enPay[e, t] = max(enPay[e, t], w / ust)
    for t, d in tr.items():
        for k, l in d.items():
            d[k] = [(w * (.35 + .65 * enPay.get((e, t), .6)) * (1 if E.tur.get(e) else .6) + 14 * E.onem.get(e, 0) + 200 * ((e, t) in ONCE), e) for w, e in l]

    def yaz(d, dil, onem):
        satir, obur = [], 'en' if dil == 'tr' else 'tr'
        for b, g in d.items():
            # yanlış yazılmış İngilizce başlık (archieving); türlü bir büyük harflisi olan türsüz küçüğü (internet, Internet)
            if dil == 'en' and b.islower() and (not B.en(b) or b not in E.tur and b.lower() in B.bas):
                continue
            # Türkçe olmayan başlık kendi İngilizcesini söyler (house, house music; run, rune)
            if dil == 'tr' and not tdk.var(b) and b in B.bas and all(b in q.lower() for l in g.values() for _, q in l):
                continue
            # özel adın aynısı bilgi vermez (Euripides = Euripides), yanında başka yazılışı varsa kalır (New York, Nevyok)
            if set(g) <= {'o', '-'} and all(q == b for l in g.values() for _, q in l):
                continue
            kar, kaba = [], all(t.lower() in KABA | KABA_EN for l in g.values() for _, t in l)
            for k, l in g.items():
                l, tek, gor = sorted(set(l), key=lambda x: (-x[0], len(x[1]), x[1])), [], set()
                # "deadline = deadline" sona kalır, Türkçede de olan sözcük (film, plan) yerinde durur; Türkçeden İngilizceye başka karşılık varsa yazılmaz
                ayni = [x for x in l if x[1].lower() == b.lower()]
                l = [x for x in l if x not in ayni]
                if ayni and not l:
                    l = ayni
                elif ayni and dil == 'en':
                    if k == 'o' and ayni[0][0] < l[0][0]:
                        pass
                    elif k == 'o' or tdk.var(b) and ayni[0][0] >= l[0][0]:
                        l = ayni + l
                    else:
                        l += ayni
                if dil == 'en' and k in 'vnad':
                    # fiilin karşılığı mastardır, öbürlerininki değildir; uyanı varsa uymayan atılır
                    l = [x for x in l if x[1][0] == '-' or mastar(x[1]) == (k == 'v')] or l
                elif k == 'v':
                    l = [x for x in l if x[1] in fiil or x[1] not in E.tur] or l
                if b.lower() not in KABA | KABA_EN and not kaba:
                    l = [x for x in l if x[1].lower() not in KABA | KABA_EN]
                    if not l:
                        continue
                l = B.ayikla(l, obur)
                for w, q in l:
                    a = kucuk(q, obur)
                    if a not in gor and w >= l[0][0] * .2:
                        gor.add(a)
                        tek.append((w, q))
                kar.append((l[0][0], k, tek[:EN_COK]))
            # bilineni olan başlıkta bütünü bilinmeyen tek sözcükler olan küme de atılır
            kar = [x for x in kar if any(' ' in q or getattr(B, obur)(q) for _, q in x[2])] or kar
            # türü bilinmeyen karşılık türlü bir kümede, fiilin isim karşılığı (travel, yolculuk) isim kümesinde varsa yinelenmez
            var = {q for _, k, l in kar if k not in '-v' for _, q in l}
            kar = [(w, k, [(p, q) for p, q in l if k not in '-v' or q not in var]) for w, k, l in kar]
            # küme sırası: ilk sözcüğün ağırlığı; aynı sözcük başka kümede de başta gidiyorsa (hızlı: sıfat ve zarf) onunki de eklenir
            pay = defaultdict(list)
            for _, k, l in kar:
                for p, q in l:
                    pay[q].append(p)
            kar = [(round(max((max(pay[q]) + .5 * (sum(pay[q]) - max(pay[q])) for _, q in l[:2]), default=0)) * (.8 if k in 'ok-' else 1), w * (1 if k in 'nvo' else 1.15), k, [q for _, q in l]) for w, k, l in kar if l]
            ust = max(x[0] for x in kar)
            kar = [x[2:] for x in sorted((x for x in kar if x[0] >= ust * .18), key=lambda x: (TUR_ONCE.get(b) != x[2], -x[0], -x[1], x[2]))]
            # Türkçe başlığın önemi yalnız ters yönden geldiyse bilinmez: karşılıklarınınkinden kestirilir, dosyaya yazılmaz
            o = 0 if b.lower() in KABA_EN else onem.get(b, 0) or (dil == 'tr' and max(E.onem.get(q, 0) for _, l in kar for q in l) * .6)
            for b in [b, *(y for y, q in YAZIM.items() if q == b and dil == 'tr')]:
                satir.append((duz(b) if dil == 'tr' else b.lower(), b, sum(o >= x for x in YAYGIN), kar))
        return sorted(satir, key=lambda x: x[:2])
    return yaz(en, 'en', E.onem), yaz(tr, 'tr', T.onem)


def ekle(en, tr):
    """ingilizce_ek.txt: elle yazılan karşılıklar kümesinin başına geçer, ilk ikisinin Türkçe maddesine İngilizcesi de yazılır."""
    E, T = {x[1]: x for x in en}, {x[1]: x for x in tr}

    def koy(D, b, k, l, yer, basa, y, dil):
        x = D.setdefault(b, (duz(b) if dil == 'tr' else b.lower(), b, y, []))[3]
        i = next((i for i, g in enumerate(x) if g[0] == k), None)
        eski = x.pop(i)[1] if i is not None else []
        eski = [q for q in eski if q not in l]
        x.insert(0 if basa or i is None and not x else len(x) if i is None else i, (k, [*eski[:yer], *l, *eski[yer:]][:EN_COK]))

    for s in EK:
        e, k, l = s
        koy(E, e, k[-1], l, 0, k[0] == '!', 5, 'en')
        for t in l[:2]:
            if t[0] != '-' and e.islower():
                k2 = 'v' if mastar(t) else k[-1]
                var = next((g[1] for g in T[t][3] if g[0] == k2), []) if t in T else []
                if e not in var:
                    koy(T, t, k2, [e], 2 if t == l[0] else 4, False, 0, 'tr')
    return sorted(E.values(), key=lambda x: x[:2]), sorted(T.values(), key=lambda x: x[:2])


def sec(l, yay):
    """Ansiklopedik özel adlar ve seyrek uzun söz öbekleri yer tutar, sözlükte aranmaz."""
    o = []
    for a, b, y, kar in l:
        ozel = b[0].isupper() and all(k in 'o-' for k, _ in kar)
        if (ozel and y < 4) or (b.count(' ') > 1 and y < 1):
            continue
        o.append(f'{b}\t' + (f'{y}\t' if yay else '') + '\t'.join(k + '|'.join(q) for k, q in kar))
    return o


if __name__ == '__main__':
    a, b = ekle(*main(*sys.argv[1:4]))
    a, b = sec(a, True), sec(b, False)
    hedef = Path(__file__).resolve().parent.parent / 'src' / 'veri' / 'ingilizce.txt'
    hedef.write_text('\n'.join([*a, '=', *b]) + '\n', encoding='utf-8')
    print(len(a), 'İngilizce,', len(b), 'Türkçe başlık,', hedef.stat().st_size // 1024, 'KB')
