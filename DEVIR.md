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
| `src/satranc.js`, `src/tasses.js`, `src/uc.js` | Satranç, sesleri (Lichess SFX takımı; varsayılan Lichess sesleri özgür değildir), three.js dışa aktarımları |
| `src/maclar.js` | Maç kartları. Kulüp logosu depoya konmaz, maç kaynağının adresinden gösterilir |
| `src/zar3.js` | Ekrana düşen zarlar |
| `src/akort.js`, `src/veri/akortlar.ts`, `src/veri/pitch.ts` | Akort cihazı: ekran ve mikrofon, düzenler ve nota hesabı, ses çözücü (başkasının MIT kodu, değiştirilmez) |
| `src/ayrikla.ts` | Hızlı ekle: gün, saat, tutar ayıklama (Türkçe ve İngilizce) |
| `src/resim`, `src/satranc` | Resim, 3D model ve motor. `main.js` içine gömülür |
| `betik/` | Tatil ve lig verisini, `betik/manzara` fotoğrafları yeniden üretir (Poly Haven kaynakları ayrıca indirilir) |

## Komutlar
```
npm ci && npm run check && npm test && npm run build
node test/tarayici/kur.mjs
node test/tarayici/dene.cjs     # genel akış
node test/tarayici/zor.cjs      # ağ hatası, bozuk veri, hız
node test/tarayici/tasma.cjs    # beş ekran boyunda taşma
node test/tarayici/satranc.cjs  # satranç ve 3D
node test/tarayici/akort.cjs    # akort cihazı, sahte mikrofonla
node test/tarayici/goz.cjs 21 0 ana arac:analiz yatay:arac:skor   # gözle bakmak için resim çizer: test/cikti/g0.png…
```
Testler ayrı kapı kullanır, birlikte koşabilir. `goz.cjs` aynı anda bir kez.

## Yayın
Sürüm numarası dört yerde aynı olmalı: `manifest.json`, `package.json`, `package-lock.json` (iki satır), `versions.json`. Yayını depo sahibi Actions → *Sürüm yayınla* → *Run workflow* ile yapar, telefonda BRAT günceller.

## Tasarım ölçütleri
- Bir iş tek yerde. Sırf sayı artsın diye araç eklenmez.
- Apple dili: az yazı, simgeli düğme, tutarlı kalite. Gerçekçi bir resmin yanına düz çizim konmaz.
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
Kodda ses üretilmez (osilatör, gürültü yok): sentez ses kullanıcıya çıtırtı gibi geldi. Hepsi `src/ses` içinde CC0 gerçek kayıt, `src/ses.js` çalar. Zar her sekmede vuruş gücüne göre ayrı kayıt, para fırlarken `para_at` (tık ve tını) ile `para_hava` (rüzgâr), ilk düşüşte `para_dus_*`. Kullanıcı düşüşü beğendi, dönüşte rüzgârı duymak istedi: `para_hava` her yarım tura bir savrulma gelecek biçimde dizildi (`betik/para_sesi.py`), `paraHavada` onu paranın gerçek açısal hızında çalar, masaya değince keser. Rüzgâr ile tının dengesi `paraHavada` içindeki iki `g` değeridir. Yeni ses eklerken lisansı kaynağından oku ve `NOTICE.md`'ye yaz. Kayıtlar zar aracı açılırken çözülür, atış da çözülmelerini bekler (`zses`, en çok 1,5 sn): sahne kurulurken telefon meşguldür, bekleme olmazsa fırlatma sesi geç kalıp hiç çalmaz. `test/tarayici/ses.cjs` sentez kullanılırsa hata verir.

## Kartlar
`src/kartlar.js` ana ekran çizimlerini tutar (zar, skor, tatil, klasör, Album Gallery vitrini). İki sütunda tek kalan küçük kart `grid()` içinde genişletilir. Haber görseli `haberResim` ile seçilir, depoya ve kasaya kaydedilmez. Album Gallery topluluk dizinindedir; kurulu değilse `obsidian://show-plugin` sayfası açılır.

## Dil
Kaynak metin Türkçedir ve anahtarın kendisidir: `_t('{0} kart var', n)`. İngilizcesi `src/en.ts`'de, kurallar `src/dil.ts` başında. `test/dil.test.ts` eksik çeviriyi, `tasma.cjs` İngilizce ekranda kalan Türkçeyi yakalar. Modül düzeyinde `_t` çağrılmaz, dil o sırada seçilmemiştir.

## Açık işler
- 0.6.0 gönderildi, yayınlanmadı (Run workflow kullanıcıda). Son yayın 0.5.0.
- iPhone'da doğrulanan: akort cihazı (keman), satranç botu, maçların gelmesi. Doğrulanacak: yeni sesler (kayıtlar kulakla dinlenmedi, ölçümle seçildi), haber görselleri, takım logoları, yüz renkleri, dosya listesi kısayolu, uyumlu tema, Album Gallery vitrinindeki düğmenin mağaza sayfasını açması.
- Kullanıcının isteği: öteki kartlara da maçlardaki gibi özen. Yapılanlar: haber, zar, satranç, skor, tatil, döviz, klasör, sıradaki maç. Kalanlar: alışkanlık boşken, sözlük, tekrar kartları, QR, metronom, akort, hesap makinesi hâlâ simge ve yazı.
- `main.js` yaklaşık 12 MB (resim, model, motor). Açılış yavaşsa önce resimler küçültülür.

## Sıradaki istek: yeni canlı bilgi kartları (başlanmadı)
Maçlar, haberler ve EGO gibi isteğe bağlı araçlar olacak:
- **Formula 1:** yarış takvimi; antrenman, sıralama, sprint ve yarış saatleri; sonuçlar; pilot ve takım puan durumu.
- **Sinema:** vizyondaki ve yakında çıkacak filmler, afiş, puan, fragman, mümkünse şehre göre seanslar.
- **Nöbetçi eczaneler:** il ve ilçe seçimi, adres, telefon, haritada açma, mesafe.
- **Akaryakıt:** şehre ve istasyona göre benzin, motorin, LPG fiyatı ve fiyat değişimi.
- **Epic Games ve Fab:** güncel ücretsiz oyunlar ve assetler, kapak, normal fiyat, kampanyanın bitişine kalan süre, biliniyorsa sıradaki ücretsizler, mağazaya doğrudan bağlantı.

Koşullar:
- Önce veri kaynakları araştırılır. Ücretsiz, güvenilir ve olabildiğince API anahtarı istemeyenler seçilir.
- Her birinin ana ekran kartı ve ayrıntılı görünümü olur. Tasarım dili, dikey ve yatay kullanım, Türkçe ve İngilizce korunur.
- Gereksiz ağ isteği olmaması için önbellek kullanılır (`src/hizmet.ts` içindeki `oku`).
- Güvenilir veri bulunamayan özellikte sahte veri kullanılmaz, kullanıcıya bildirilir.

Bakılacak ilk adresler. Hiçbiri denenmedi, kullanım koşulları okunmadı:
- Formula 1: Jolpica (`api.jolpi.ca/ergast/f1`), OpenF1 (`api.openf1.org`), maçlarda kullanılan ESPN'in yarış uçları.
- Epic: mağazanın `freeGamesPromotions` ucu. Fab: sitesi otomatik istekleri engelliyorsa aşılmaz, kullanıcıya bildirilir.
- Akaryakıt: EPDK'nın yayınladığı fiyatlar, dağıtım şirketlerinin kendi fiyat sayfaları.
- Nöbetçi eczane: il eczacı odaları ve il sağlık müdürlükleri. Bütün illeri kapsayan anahtarsız bir kaynak olmayabilir.
- Sinema: TMDB ücretsiz ama anahtar ister. Şehre göre seans için açık bir kaynak olmayabilir.

Yeni kaynak eklenince `README.md` içindeki "What it sends" tablosuna yazılır. Kullanıcının konumu, ili ve ilçesi depoya veya testlere konmaz.
