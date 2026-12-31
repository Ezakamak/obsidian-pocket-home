# Devir notu

Projeye yeni başlayan (insan ya da yapay zekâ) için kısa harita. Kullanıcıya dönük bilgi README.md'de, lisanslar NOTICE.md'de.

## Nerede ne var
| Dosya | İş |
| --- | --- |
| `src/main.ts` | Eklenti, görünüm, ayar sekmesi, telefonda tam ekran ve yatay yerleşim |
| `src/kopru.ts` | Arayüz ile Obsidian arasındaki tek kapı: okuma, yazma, ayar |
| `src/kasa.ts`, `src/veri/*.ts` | Günlük not okuma/yazma ve ağ okuyucuları. Obsidian'a bağlı değildir, `npm test` bunları sınar |
| `src/hizmet.ts` | İstekler: önbellek, sıra, bir kez hemen yeniden deneme, hata olunca seyrekleşme |
| `src/ekran.js`, `src/stil.css` | Arayüzün kendisi |
| `src/araclar.js` | Araç kataloğu: her araç `T` kaydı + `V` görünüm + `A` eylem |
| `src/satranc.js`, `src/tasses.js`, `src/uc.js` | Satranç, sesleri (ChessX programının kendi sesleri, GPL; varsayılan Lichess sesleri özgür değildir), three.js dışa aktarımları |
| `src/maclar.js` | Maç kartları. Kulüp logosu depoya konmaz, maç kaynağının adresinden gösterilir |
| `src/zar3.js` | Ekrana düşen zarlar |
| `src/akort.js`, `src/veri/akortlar.ts`, `src/veri/pitch.ts` | Akort cihazı: ekran ve mikrofon, düzenler ve nota hesabı, ses çözücü (başkasının MIT kodu, değiştirilmez) |
| `src/canli/` | Canlı bilgi kartları: namaz, eczane, akaryakıt, Formula 1, sinema, ücretsiz oyunlar. Sözleşme `index.js` başında, kaynak notları `OKU.md`'de, ayrıştırma `src/veri/<ad>.ts`'de |
| `src/arac/` | Kendi dosyasına ayrılan araç ekranları: `<ad>.js`, `.css`, `.en.ts` |
| `src/depo.ts` | Canlı kartların cihazda duran son yanıtları. Kasaya ve `data.json`'a girmez, kart kaldırılınca silinir |
| `src/ayrikla.ts` | Hızlı ekle: gün, saat, tutar ayıklama (Türkçe ve İngilizce) |
| `src/resim`, `src/satranc` | Resim, 3D model ve motor. `main.js` içine gömülür |
| `betik/` | Tatil, lig, Formula 1 ve namaz yeri verisini, zar resimlerini (`zar_resim.mjs`), `betik/manzara` fotoğrafları yeniden üretir (Poly Haven kaynakları ayrıca indirilir) |

## Komutlar
```
npm ci && npm run check && npm test && npm run build
node test/tarayici/kur.mjs
node test/tarayici/dene.cjs     # genel akış
node test/tarayici/zor.cjs      # ağ hatası, bozuk veri, hız
node test/tarayici/tasma.cjs    # beş ekran boyunda taşma
node test/tarayici/satranc.cjs  # satranç ve 3D
node test/tarayici/akort.cjs    # akort cihazı, sahte mikrofonla
node test/tarayici/namaz.cjs    # kart denemeleri: namaz, eczane, yakit, f1, sinema, epic
node test/tarayici/goz.cjs 21 0 ana arac:analiz yatay:arac:skor   # gözle bakmak için resim çizer: test/cikti/g0.png…
```
Testler ayrı kapı kullanır, birlikte koşabilir. `goz.cjs` aynı anda bir kez.

## Yayın
Sürüm numarası dört yerde aynı olmalı: `manifest.json`, `package.json`, `package-lock.json` (iki satır), `versions.json`. Yayını depo sahibi Actions → *Sürüm yayınla* → *Run workflow* ile yapar, telefonda BRAT günceller.

## Tasarım ölçütleri
- Bir iş tek yerde. Sırf sayı artsın diye araç eklenmez.
- Apple dili: az yazı, simgeli düğme, tutarlı kalite. Gerçekçi bir resmin yanına düz çizim konmaz.
- Jenerik çizim, parlayan gradyan, renkli üst şerit ve süs simgesi konmaz: kullanıcı bunlara "ai slop kokuyor" dedi. Yerine gerçek resim (afiş, kapak, 3B modelden çekilmiş zar), veriden çıkan eğri ya da sade tipografi.
- Gri buğulu cam görünüm kullanıcının beğendiği şeydir, renklendirilmez. Canlılık gerçek içerikten ve dokunuşa verilen küçük hareketten gelir.
- Şehir, kaynak, durak gibi ayarlar ilgili ekranda yapılır, kullanıcı ayar sekmesine yollanmaz.
- Her ekran yatayda da tasarlanır. Gösterilen veri gerçek veridir, uydurma tavsiye yazılmaz.
- Notlar düz Markdown'dır, yalnız dokunulan satır değişir.

## iOS'ta öğrenilenler
- Üst katman soluklaşınca `backdrop-filter` bir an kapanır: ana ekran kartlarında bulanıklık yoktur.
- Ekrandan geniş bir katmanı uzun süre `transform` ile kaydırmak kenarda boş şerit bırakır: gökyüzü kaymaz.
- Tuval okuması renkli gürültü katabilir: WebGL dokusu gerekiyorsa sayıdan üretilir.
- `⏮ ▶` gibi karakterler emojiye döner: simgeler SVG'dir.
- Obsidian'ın genel stilleri `img`, `button`, `input` üstüne yazar; sıfırlama `stil.css` başındadır. Kısa sınıf adları çakışabilir, yeni bileşene kendine özgü ad verilir.
- Kutuya yazarken düğmeye basmak odağı bozmaz; arka plan yenilemesi odak varken paneli çizmez, eylem kendisi `paint()` çağırır.
- Mikrofon: izin dokunuşla istenir, ses bağlamı mikrofondan sonra kurulur, çıkarken ikisi de kapatılır (yoksa telefon arama modunda kalır).
- WebGL üstünde bulanık cam kullanılmaz; 3D sahne yalnız değişince çizilir.

## Tema
`theme.css` depo kökündedir, derlemede `tema` modülüyle eklentinin içine de girer; `src/tema.ts` ayardaki düğmeyle kasaya yazar. Obsidian'ın tema yöneticisi (`app.customCss`) belgelenmemiştir, yoksa kullanıcı Görünüm ayarından seçer. Renk değişince `test/tema.test.ts` okunurluğu, `tasma.cjs` eklenti ekranının değişmediğini denetler. Topluluk dizinine verilecekse tema ayrı depo ister.

## Ses
Kodda ses üretilmez (osilatör, gürültü yok): sentez ses kullanıcıya çıtırtı gibi geldi. Hepsi `src/ses` içinde CC0 gerçek kayıt, `src/ses.js` çalar. Zar her sekmede vuruş gücüne göre ayrı kayıt, para fırlarken `para_at`, ilk değişte `para_dus`, 0,11 sn sonra masada kenarında dönüp yatarken `para_don`. Kullanıcı bu sesleri dinleyip kendisi seçti (satranç: ChessX, para: fırlat, düş, masada dön; zar sesleri kalsın dedi). Hızı ya da perdesi değiştirilmiş kaydı sentetik buluyor: kayıtlar `hiz: 1` ile çalar. Paranın masadaki dönüşü fizikten değil `masada()` işlevinden gelir (zar3.js), salınımlar kaydın vuruş anlarına (`SALIN`) bağlıdır. Ses değiştirilecekse önce adaylar dinletilir. Yeni ses eklerken lisansı kaynağından oku ve `NOTICE.md`'ye yaz. Kayıtlar zar aracı açılırken çözülür, atış da çözülmelerini bekler (`zses`, en çok 1,5 sn): sahne kurulurken telefon meşguldür, bekleme olmazsa fırlatma sesi geç kalıp hiç çalmaz. `test/tarayici/ses.cjs` sentez kullanılırsa hata verir.

## Kartlar
`src/kartlar.js` ana ekran çizimlerini tutar (zar, skor, tatil, klasör, Album Gallery vitrini). İki sütunda tek kalan küçük kart `grid()` içinde genişletilir. Haber görseli `haberResim` ile seçilir, depoya ve kasaya kaydedilmez. Album Gallery topluluk dizinindedir; kurulu değilse `obsidian://show-plugin` sayfası açılır.

## Dil
Kaynak metin Türkçedir ve anahtarın kendisidir: `_t('{0} kart var', n)`. İngilizcesi `src/en.ts`'de, kurallar `src/dil.ts` başında. `test/dil.test.ts` eksik çeviriyi, `tasma.cjs` İngilizce ekranda kalan Türkçeyi yakalar. Modül düzeyinde `_t` çağrılmaz, dil o sırada seçilmemiştir.

## Açık işler
- Son yayın 0.6.0. Sonrası dalda, yayınlanmadı (Run workflow kullanıcıda).
- iPhone'da doğrulanan: akort cihazı (keman), satranç botu, maçların gelmesi. Doğrulanacak: yeni sesler (kayıtlar kulakla dinlenmedi, ölçümle seçildi), haber görselleri, takım logoları, yüz renkleri, dosya listesi kısayolu, uyumlu tema, Album Gallery vitrinindeki düğmenin mağaza sayfasını açması.
- Kullanıcının isteği: öteki kartlara da maçlardaki gibi özen. Yapılanlar: haber, zar, satranç, skor, tatil, döviz, klasör, sıradaki maç. Kalanlar: alışkanlık boşken, sözlük, tekrar kartları, QR, metronom, akort, hesap makinesi hâlâ simge ve yazı.
- `main.js` yaklaşık 13,5 MB (resim, model, motor). Açılış yavaşsa önce resimler küçültülür.

## Canlı bilgi kartları
İsteğe bağlıdır; araç eklenmeden, yer isteyen kartta yer seçilmeden hiçbir istek gitmez. Yeni kart: `src/canli/<ad>.{js,css,en.ts}`, `src/veri/<ad>.ts`, `test/<ad>.test.ts`, `test/veri/<ad>.js`, `test/tarayici/<ad>.cjs`; `index.js` ve `en.ts`'e bir satır, README'deki "What it sends" tablosuna kaynağı.
- Ana ekran kartları 20 saniyede bir yeniden yazılır. Süren bir geçişin kesilmemesi için o öğeye içeriğini anlatan bir `data-sabit` anahtarı verilir, anahtar değişmedikçe öğe yerinde kalır (`bas`, ekran.js). Kartın kendi hareketi `kartTik()` ile yürür.
- Kullanıcının konumu, ili ve ilçesi depoya ya da testlere konmaz.
- Bulunamayan veriler, sahtesi konmadı: Formula 1 canlı sıralama; Fab'ın fiyatı ve sıradakileri (sitesi otomatik okumayı yasaklıyor, yalnız Epic'in forum duyurusu okunur); ilçe ya da istasyon akaryakıt fiyatı ve yarınki zam; İstanbul'un tam nöbetçi listesi; bayram namazı saati.
- İzni belirsiz kaynaklar: sinemalar.com ve nobetcieczane.org (herkese açık, yazılı izin yok), maç kartındaki ESPN (şartları betikle erişimi yasaklıyor, izinli bir kaynak bulunursa değiştirilmeli).
- Telefonda denenmedi: pusula, arama ve harita düğmeleri, iPhone'dan EPDK isteği.
