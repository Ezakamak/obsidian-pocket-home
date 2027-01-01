# Devir notu

Projeye yeni başlayan (insan ya da yapay zekâ) için kısa harita. Kullanıcıya dönük bilgi README.md'de, lisanslar NOTICE.md'de.

## Nerede ne var
| Dosya | İş |
| --- | --- |
| `src/main.ts` | Eklenti, görünüm, ayar sekmesi, telefonda tam ekran ve yatay yerleşim |
| `src/kopru.ts` | Arayüz ile Obsidian arasındaki tek kapı: okuma, yazma, ayar |
| `src/kasa.ts`, `src/veri/*.ts` | Günlük not okuma/yazma ve ağ okuyucuları. `veri/` Obsidian'a bağlı değildir, `npm test` bunları sınar |
| `src/komut.ts`, `src/templater.ts`, `src/veri/`: `gunluk_ayar`, `kartoku`, `dosya`, `kuyruk`, `komut` | Öbür eklentilerle uyum: kısayollar, şablon sırası, günlük not ayarı, tekrar kartları, dosya türü ve özeti (aşağıda "Öbür eklentiler") |
| `src/dizin.ts`, `src/veri/gorev.ts`, `src/veri/gorev_not.ts` | Kasadaki tarihli görevlerin dizini; satır çözücü; TaskNotes ve Full Calendar notları. Öbür eklentilerin ayarına yalnız `dizin.ts` bakar |
| `src/hizmet.ts` | İstekler: önbellek, sıra, bir kez hemen yeniden deneme, hata olunca seyrekleşme |
| `src/ekran.js`, `src/stil.css` | Arayüzün kendisi |
| `src/araclar.js` | Araç kataloğu ve bağlantılar: her araç `T` kaydı + `V` görünüm + `A` eylem |
| `src/satranc.js`, `src/tasses.js`, `src/uc.js` | Satranç, sesleri (ChessX programının kendi sesleri, GPL; varsayılan Lichess sesleri özgür değildir), three.js dışa aktarımları |
| `src/maclar.js` | Maç kartları. Kulüp logosu depoya konmaz, maç kaynağının adresinden gösterilir |
| `src/zar3.js` | Ekrana düşen zarlar |
| `src/akort.js`, `src/veri/akortlar.ts`, `src/veri/pitch.ts` | Akort cihazı: ekran ve mikrofon, düzenler ve nota hesabı, ses çözücü (başkasının MIT kodu, değiştirilmez) |
| `src/canli/` | Canlı bilgi kartları: namaz, eczane, akaryakıt, Formula 1, sinema, ücretsiz oyunlar. Sözleşme `index.js` başında, kaynak notları `OKU.md`'de, ayrıştırma `src/veri/<ad>.ts`'de |
| `src/arac/` | Araç ekranları: `sozluk`, `kart` (tekrar ve QR), `ritim` (metronom), `hesap` (hesap makinesi ve çevirici), `gunluk` (alışkanlık ve harcama), `liste` (liste ve skor), `komut` (kısayollar), `gok` (hareketli arka plan). Her biri `<ad>.js`, `.css`, `.en.ts`; hesabı `src/veri/` altında ve Obsidian'a bağlı değil. `araclar.js` onları tek satırla bağlar |
| `src/veri/ingilizce.txt`, `ingilizce.ts` | Sözlüğün çevrimdışı İngilizce-Türkçe listesi ve onu okuyan kod; aynı dosya FreeDictionaryAPI.com yanıtını da ayrıştırır |
| `src/depo.ts` | Canlı kartların cihazda duran son yanıtları. Kasaya ve `data.json`'a girmez, kart kaldırılınca silinir |
| `src/ayrikla.ts` | Hızlı ekle: gün, saat, tutar ayıklama (Türkçe ve İngilizce) |
| `src/resim`, `src/satranc` | Resim ve 3D model. Motorla (npm `stockfish`) birlikte `main.js` içine gömülür |
| `betik/` | Tatil, lig, Formula 1, namaz yeri ve İngilizce-Türkçe kelime (`ingilizce.py`) verisini, zar resimlerini (`zar_resim.mjs`), `betik/manzara` fotoğrafları yeniden üretir (Poly Haven kaynakları ayrıca indirilir) |

## Komutlar
```
npm ci && npm run check && npm test && npm run build
node test/tarayici/kur.mjs
node test/tarayici/dene.cjs     # genel akış
node test/tarayici/zor.cjs      # ağ hatası, bozuk veri, hız
node test/tarayici/tasma.cjs    # beş ekran boyunda taşma
node test/tarayici/satranc.cjs  # satranç ve 3D
node test/tarayici/akort.cjs    # akort cihazı, sahte mikrofonla
node test/tarayici/namaz.cjs    # kartlar: namaz, eczane, yakit, f1, sinema, epic
node test/tarayici/sozluk.cjs   # araç ekranları: sozluk, kart, ritim, hesap, gunluk, liste; arka plan: gok; ses: ses
node test/tarayici/otobus.cjs   # otobüs: üç şehirde durak, hat, canlı liste, kart, kopuk bağlantı
node test/tarayici/komut.cjs    # kısayollar: seçme, çalıştırma, sıralama, geri alma, kapalı eklenti
node test/tarayici/uyum_not.cjs # Periodic Notes, Templater yazma sırası, Spaced Repetition, son notlarda çizim/pano/tuval/tablo
node test/tarayici/gorev.cjs    # kasadaki görevler: plan, ay, geciken, işaretleme, öbür eklentilerin taklitleri
node test/tarayici/gorev_zor.cjs # aynısının zor hâlleri: çift dokunma, geri alma, tekrarlanan iş, beklenmedik Tasks yanıtı
node test/tarayici/cubuk.cjs    # Obsidian'ın alt çubuğu birden çok Pocket Home sekmesiyle, ayar anahtarı, maç kartında adlar
node test/tarayici/gorev_hiz.cjs # 5000 not, 20.000 görev: açılış, dizin, en uzun iş
node test/tarayici/kartlar.cjs  # altı kartın ana ekrandaki yazıları beş genişlikte: üst üste binme, taşma, kırpılma. Kart biçimi değişince koşulur
node test/tarayici/goz.cjs 21 0 ana arac:analiz yatay:arac:skor   # gözle bakmak için resim çizer: test/cikti/g0.png…
```
Testler ayrı kapı kullanır, birlikte koşabilir. `goz.cjs` aynı anda bir kez.

## Yayın
Sürüm numarası dört yerde aynı olmalı: `manifest.json`, `package.json`, `package-lock.json` (iki satır), `versions.json`. Yayını depo sahibi Actions → *Sürüm yayınla* → *Run workflow* ile yapar; Obsidian eklentiyi topluluk dizininden günceller.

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
Kodda ses üretilmez (osilatör, gürültü yok): sentez ses kullanıcıya çıtırtı gibi geldi. Hepsi `src/ses` içinde CC0 gerçek kayıt, `src/ses.js` çalar. Zar her sekmede vuruş gücüne göre ayrı kayıt, para fırlarken `para_at`, ilk değişte `para_dus`, 0,11 sn sonra masada kenarında dönüp yatarken `para_don`. Kullanıcı bu sesleri dinleyip kendisi seçti (satranç: ChessX, para: fırlat, düş, masada dön; zar sesleri kalsın dedi). Hızı ya da perdesi değiştirilmiş kaydı sentetik buluyor: kayıtlar `hiz: 1` ile çalar. Paranın masadaki dönüşü fizikten değil `masada()` işlevinden gelir (zar3.js), salınımlar kaydın vuruş anlarına (`SALIN`) bağlıdır. Ses değiştirilecekse önce adaylar dinletilir. Satrançta her türün tek kaydı vardır, bir türe yeniden birden çok kayıt konmaz: hamleler sırayla oynandığı için beyaza hep biri, siyaha hep öteki denk gelir. Yeni ses eklerken lisansı kaynağından oku ve `NOTICE.md`'ye yaz. Kayıtlar zar aracı açılırken çözülür, atış da çözülmelerini bekler (`zses`, en çok 1,5 sn): sahne kurulurken telefon meşguldür, bekleme olmazsa fırlatma sesi geç kalıp hiç çalmaz. `test/tarayici/ses.cjs` sentez kullanılırsa hata verir.

## Kartlar
`src/kartlar.js` ana ekran çizimlerini tutar (zar, skor, tatil, klasör, Album Gallery vitrini). İki sütunda tek kalan küçük kart `grid()` içinde genişletilir. Haber görseli `haberResim` ile seçilir, depoya ve kasaya kaydedilmez. Album Gallery topluluk dizinindedir; kurulu değilse `obsidian://show-plugin` sayfası açılır.

## Araç ekranları
- Yeniden çizimde (`paint`, 20 sn'lik yenileme) süren hareket kesilmesin diye öğe `data-sabit` taşır; anahtar görünen içeriktir. İçerik yerinde değiştirilirse anahtar da güncellenir, yoksa eski yazı kalır.
- Tekrar kaydı `D.kd[soru] = {b,d,t,s}`; anahtar notta yazdığı gibi ham sorudur. Wi-Fi alanları `data-qrf` ile dinlenir: `data-fm` yapılırsa parola `data.json`'a yazılır.
- QR resmi tuvalden değil sayıdan üretilir (iOS tuval okumasına gürültü katabilir).
- Sözlük: arama küçük harf ister; bulunamayınca 200 koduyla `{"error"}` döner; `►` başka maddeye göndermedir. Ses kayıtlarını TDK dışarıya kapatmış, aşılmaz.
- Sözlüğün İngilizcesi: Türkçe karşılıklar paketteki listeden hemen ve bağlantısız çıkar; yalnız tanımlar, söyleyiş ve eş anlamlılar FreeDictionaryAPI.com'dan gelir (bilinmeyen sözcükte 200 ve boş `entries`; büyük harfi ayırır, bu yüzden listedeki yazılışla sorulur). Kaynağı sayfada adıyla ve Wiktionary bağlantısıyla göstermek kullanım şartıdır, kaldırılmaz. Liste derlemede sıkıştırılır (`kelimeler` modülü, yaklaşık 870 KB), ilk aramada açılır; ana ekran kartı açtırmaz.
- Liste `betik/ingilizce.py` ile üretilir (girdileri başında yazar). İngilizceden Türkçeye sıra kaynağın sırasıdır; ters yönün puanı eklenmez, seyrek sözcük (ulu, avrat) wordfreq sıklığıyla geriler. Türü kaynakta yanlış olanı (`work` altında çalışmak, yalnız fiil yazılan `phone`) `turler` düzeltir. TDK'de de wordfreq'te de olmayan karşılık, bilineni varken atılır. Kaynaktaki düşük puanlı çiftler çoğunlukla yanlıştır, atılır.
- Yanlış bir karşılık görülürse `RET`, sırası kötüyse `ONCE`, kümesi kötüyse `TUR_ONCE`, kaba sözler `KABA`: dosya elle düzeltilmez, betik yeniden koşulur. Kaynakta hiç olmayan (afford) ya da en bilinen karşılığı eksik (large, büyük) günlük sözcükler `betik/ingilizce_ek.txt`'e elle yazılır. Betik değişince en sık 3000 İngilizce ve 1700 Türkçe sözcüğün ilk karşılığı gözle okunur.
- Büyük harf ayrı maddedir: Turkey ile turkey ayrı açılır, ayrı sorulur, ayrı saklanır. Listede olmayan sözcük yazıldığı gibi, yoksa küçük harfle sorulur. Şapkasız yazılış (dükkan) şapkalısını da bulur.
- `D.szs` geçmişi iki dilde ortaktır: İngilizce kaydın üçüncü alanı `'en'`, dördüncüsü türüdür; iki alanlı eski kayıt Türkçedir. `D.szd` son seçilen dildir.
- Çevirici eğrisi `N.kartOku` ile `doviz/USD-TRY` adıyla günde bir kez alınır; ters yön aynı kaydı kullanır.
- Alışkanlık ve harcama geçmişi `kopru.eskiIste()` ile ilk çizimde okunur; tarihi değişmeyen not yeniden açılmaz.
- Listede silinen satır `kopru.listeGeri` ile eski sırasına döner.
- iPhone'da `navigator.vibrate` yoktur, `titre()` anahtar biçimli kutuyu kullanır.

## Öbür eklentiler
Hiçbiri gerekli değildir. Nesneleri `app.plugins.plugins[id]` ile alınır (`enabledPlugins`'e bakılmaz: gecikmeli açılan eklenti orada olmayabilir), alanları `alan()` ile ya da `try` içinde okunur. Okuduğumuz iç adlar belgelerde yazmaz, açık kaynaklarına bakılarak yazıldı (Templater 2.20-2.27, Periodic Notes ve 1.0 denemesi, Spaced Repetition 1.14-1.16); bulunmazsa o uyum sessizce kapanır. Sürümden sürüme değişen yerlerde eskisi de okunur ve ikisi de `uyum_not.cjs`'te taklit edilir.
- Günlük notun yeri yalnız `Kasa.ayar()` ile öğrenilir (`veri/gunluk_ayar.ts`): Periodic Notes'un günlük notu açıksa o, değilse çekirdek ayar. 1.0 denemesinde takvim kümesi varsa yalnız seçili küme geçerlidir: eski `daily` kaydı orada da durur ama kullanıcının değiştirdiği o değildir.
- Templater notu okur, hazırlar, sonra bütün metni geri yazar; arada yazılan satır silinir. Bu yüzden günlük nota yazan her iş önce `templater.bekle()` der. Kendi tetiği açıksa (dosyadan 300 ms sonra) karışılmaz, kapalıysa `overwrite_file_commands` bir kez çağrılır. Tetiğin yeri 2.21'de değişti: düğme cihazın deposunda (`templater-local-settings`), kip `trigger_on_file_creation_mode` alanında, eski alanlar silinmiş (`tetik()`). Tetik açık ve klasör şablonu varken boş nota hemen yazılırsa şablon hiç konmaz, o da beklenir. 90 saniyeden uzun süren iş (açık kalan soru penceresi) beklenmez; bitince satır yerinde mi diye bakılır, yoksa yeniden konur. Yeni bir yazma yolu eklenirse `dosya()` ya da `bekle()` üzerinden geçmelidir.
- Alışkanlık, not açılıp şablon işlendikten sonra yazılan metnin içinde aranır: şablon `- [ ] Su` yazıyorsa o işaretlenir, ikinci satır açılmaz.
- Excalidraw ve Kanban notun sonunu kendileri yazar: `kuyruk()` o bölümün başladığı satırdır. `gez()` ona girmez, `ekle()` ve `listeyeEkle()` önüne yazar. Panoda yeni madde ilk sütuna girer, arşiv liste sayılmaz ("Temizle" arşivi silmesin).
- Kartlarda " :: " satırının sorusu harfi harfine eski hâliyle kalır, ilerlemenin anahtarıdır. Her notta okunan tek biçim budur.
- Boşluksuz `a::b`, `a:::b` ve "?" kartları yalnız Spaced Repetition'ın okuyacağı notta okunur: notta kart etiketi (onun `flashcardTags` ayarı, yoksa `#flashcards`) ya da `<!--SR:` varsa, ya da eklenti klasörleri deste sayıyorsa (`convertFoldersToDecks`). Sınır kaldırılmaz: günlük nottaki `sleep:: 7` Dataview alanıdır, eklentisi olmayan kullanıcıda da kart olup çıkmıştı.
- Kart notundaki alanı satırın kendisi belli eder: `KESIN` adlar, ya da `ALAN` adı ve değerin tarih, sayı, bağlantı olması (`VERI`). Alt alta satırların çoğu böyleyse (`obekSay`, öbek başına bir kez) öbür tek sözcükler de alandır; `time:: zaman` bir sözlük listesinde karttır. Yanlış ayrılan satır görülürse `test/kartoku.test.ts`'e eklenir.
- Spaced Repetition'ın ayarı 1.14'te `data.settings`, 1.15.4'te ve sonrasında `dataManager.data.settings`. Eklenti açılırken `dataManager` hata verir: o sırada varsayılanlar geçerlidir, sonraki okumada düzelir.
- Kartların ilk okuması bütün kasayı gezebilir: ekran çizildikten sonra yapılır (`kartHazir`), değişmeyen not yeniden açılmaz.
- Çizimin resmi: önce `.dark`, sonra düz, sonra `.light`. Düz ve açık resmin zemini saydam olabilir, bu yüzden beyaz kâğıda konur (`.ckz`).
- Panonun sütunları listede Obsidian'ın önbelleğinden gelir, dosya açılmaz; yalnız en son notun özeti için bir dosya okunur.
- Kısayollar (`ayar.komutlar`, `{id, ad}`): `app.commands` belgelenmemiştir. Yalnız açık yazıda çalışanlar (`editorCallback`) listelenmez; `checkCallback(true)` şu an "hayır" diyen komut listede "Ana ekrandayken çalışmaz" notuyla durur. Komut çalışmadan önce bizim sayfamız kapanır ki açılan pencere ya da not öne gelsin. Simgenin svg'si metin olarak alınır ve temizleyiciden geçer. Komut hiçbir zaman dokunulmadan çalışmaz.

## Ayrı pencere ve ayar sekmesi
- `ph-cubuksuz` (body) ve `ph-tam` (kaplar) bütün sekmelerin ortağıdır: aynı anda birkaç Pocket Home sekmesi açık olabilir, arkadaki onlara dokunmaz (`birak`). Çubuğu gizleme anahtarı hem ayarlarda hem Düzenle ekranında durur, ayarlardakini kaldırma.
- Eklenti masaüstünde ayrı pencerede açılabilir: `.js` dosyalarında `document` yazılmaz, `c.ownerDocument` kullanılır (`activeDocument` o an başka pencere olabilir). Görünüm pencere değiştirince `yerles()` ekranı baştan kurar.
- Ayar satırları `AyarSekmesi.satirlar()` içinde bir kez yazılır: Obsidian 1.13 ve sonrası `getSettingDefinitions()` ile kendisi çizer ve aramada gösterir, eskisinde `display()` çizer. Yenilemek için `tazele()` çağrılır. 1.13 çizimi gerçek uygulamada görülmedi, yalnız taklitte denendi.

## Kasadaki görevler
Plan, ay noktaları ve ana kart tek listeyi kullanır: `Kopru.islerKur()`. Liste okunan günlük notlardan (`Gun.kutular`) ve `Dizin`den gelir; okunan günlük notun satırları dizinden ayrıca alınmaz. Yalnız ekranda görünebilecek günler (bu hafta, açık ay) ve gecikenler çıkarılır.
- Dizin Tasks eklentisinin yolunu izler: `metadataCache` onay kutusu var demedikçe not okunmaz, satırın yeri de oradan alınır (kod bloğu orada yoktur). Tarama ilk çizimden sonra, onar onar. `changed` olayı metni de verir, okuma gerekmez. Yazdıktan sonra önbellek eskidir: o not yazılan metinden çözülür.
- Gün: planlanan, son gün ve hatırlatma ayrı ayrı; başlangıç yalnız tek başınaysa. Günlük nottaki satırın kendi tarihi varsa notun gününde değil o gündedir. Kanban'ın tarihi son gün sayılır. Geciken, son güne (yoksa planlanan güne) bakar; yalnız hatırlatması geçen görev geciken değildir.
- Tarih metin olarak taşınır, `Date`'e çevrilip geri yazılmaz: saat dilimiyle kayar. Olmayan gün (31 Şubat) tarih sayılmaz, işareti metinde kalır.
- "3.50 TL" saat değildir: noktalı saat yalnız aralıkta (9.30-10.15) sayılır. Aralığın arkasında birim varsa ("3.50-4.20 TL", `MIKTAR`) ya da iki ucu da gün.ay okunuyorsa ("12.05-14.05 izin") yazı olduğu gibi kalır.
- Yazıdan yalnız işaret olduğu kesin olan silinir: 🆔 ⛔ 🏁 ve öncelik emojisi satırın sonundaysa (Tasks da yalnız orada okur), kimlik ayrıca Tasks açıksa ya da satırda başka görev işareti varsa. Vurgu işaretleri yalnız sözcük kenarında.
- Alışkanlık ve harcama başlığındaki onay kutusu ancak tarihi varsa görevdir (`Gun.kutular`, `tarihli`); günlük not okunsa da dizinden gelse de aynı.
- İşaretleme: Tasks açıksa `apiV1.executeToggleTaskDoneCommand`. Dönen metin iki satır ya da boş olabilir. Ara durumu olan düzende istenen hâle gelene kadar yeniden çağrılır. Yineleme varsa ve dönen metinde ikinci satır yoksa yazılmaz, not açılır: sonraki tarih kaybolur; `🏁 delete` taşıyanda ise Tasks yalnız sonraki satırı döndürür, o yazılır. Tasks yalnız tanıdığı satırda çağrılır (`tasksGorur`): imden sonra sekme olan satıra ikinci bir kutu ekliyor. Dönen satırlardan birinin yazısı görevinkinden başkaysa ya da `🏁 delete` yokken boş metin gelirse yanıt alınmaz, olağan işaret konur. Aynı nedenle Reminder'ın ayraç içindeki 🔁 işareti, TaskNotes'un yinelenen notu ve genel süzgece uymayan yinelenen satır da yalnız açılır.
- Tasks ayarını dışarı vermez; `loadData()` ile kendi dosyasından okunur, en çok on saniyede bir ve her işaretlemeden önce. Ayar okunamazsa son bilinen kalır. Genel süzgeç günlük notlarda aranmaz.
- Full Calendar yalnız kendi klasörlerindeki notları gösterir, biz de öyle (`calendarSources`, türü `local`): yoksa `date` alanı olan her not etkinlik sanılır. Tam günlük etkinlikte `endDate`, yinelenende `endRecur` bitişten sonraki gündür. RRULE'un sık kullanılan bölümü çözülür, ötekilerde yalnız başlangıç günü gösterilir.
- Aynı iş bir kez (`tekle`, kopru.ts): TaskNotes notunun içindeki satır ya da yalnız o nota giden `[[bağlantı]]`, yazısı notun başlığı ya da adıyla aynıysa notun göründüğü gün yazılmaz. Bağlantı dosya adıyla değil çözülen yolla karşılaştırılır. Başka yazılı satır ayrı iştir, etkinlik notundaki satır hep gösterilir, not bittiyse açık satır saklanmaz: iki kez görünmek, hiç görünmemekten iyidir.
- İşareti geri almak bu oturumda önceki hâli bire bir getirir ([/], `in-progress`; `geriSatir`, `geriNot`). Yeniden koymak ancak bir dakika içinde: sonradan bitirilen iş bugünün tarihini alır.
- Yazılan iş liste yenilenene kadar ikinci dokunuşu almaz (`Kopru.yazilan`). Ayrıca yerindeki satırın yalnız işareti değişmişse `degistir` eş metinli başka satıra gitmez.
- Geciken listesi elli elli açılır: 2400 satır bir kerede çizilince yavaş işlemcide 3 saniye donuyordu.
- Düğmenin numarası (`data-done`) işin kendisine bağlıdır, sırasına değil: liste arkada yenilenince ekrandaki düğme başka işi işaretlemez.
- Eklentilerin biçimi kaynak kodlarından okundu (Tasks 8.8, TaskNotes 5.3, Kanban 2.0, Reminder 1.11, Full Calendar), gerçek eklentilerle birlikte denenmedi.
- Ölçüm (`gorev_hiz.cjs`, işlemci 4 kat yavaş): 5000 not ve 20.000 görevde açılış değişmedi, dizin 5 saniyede kuruldu, ekranı en çok 0,1 saniye bekletti; geciken listesini açmak 0,16 saniye.

## Otobüs
Ayrıştırma `src/veri/otobus.ts`; şehre göre adresler ve okuyucular `KAYNAK` tablosunda, yeni şehir oraya eklenir. Ayar `otobus.sehir` (`ankara`, `izmir`, `istanbul`); alan yoksa Ankara'dır. Durak ekranındaki şehir düğmesi yalnız numaranın nerede aranacağını seçer, kayıtlı şehir, durak ve hatlar durak bulununca birlikte değişir. Yazılan numara şehriyle birlikte yalnız oturumda durur, `data.json`'a girmez. Gönderilen aramayı "Bitti" durdurmaz, şehir değiştirmek durdurur; ekranda ve ayarlarda yalnız son arama geçerlidir (`hizmet.durakAra`). Yanıt gelirken kutuya yazılıyorsa yalnız altındaki bölüm yenilenir (`durakCiz`).
- Ankara (EGO) ve İstanbul (İETT'nin kendi sitesi, iett.istanbul) belgesizdir, yazılı izin de yasak da yok; biçim haber verilmeden değişebilir. İzmir belediyenin belgeli açık veri servisidir, CC BY 4.0: atıf satırı ve lisans bağlantısı kaldırılmaz.
- Ankara'da hat başına, İzmir ve İstanbul'da durak başına tek istek gider; hat seçmek yeni istek getirmez. Sorma aralığı `aralik()`. Durak adı ve hatları 6 saat bellekte kalır, hattı olmayan durak bir dakika; okunamayan yanıt saklanmaz ve "hat yok" diye gösterilmez.
- İzmir: süre saniyedir ve aracın `gpsTime` anındaki yerinden hesaplanır, yanıt ise sunucuda bir dakika saklanır. Varış bu yüzden yanıtın değil konumun anından sayılır. Hat adı iki yönde aynı yazılır, yönü `starting` ve `ending` söyler. Süzgeçsiz durak listesi 5 MB'tır, OData süzgeciyle sorulur ve yanıtın biçimi değişir (`value`). Tarife ucu ilk duraktan kalkışı verir, bu duraktaki saat diye gösterilmez.
- İstanbul: yalnız tam dakika gelir, yanında yazan saat dakikayla tutmayabilir; dakika esas alınır. Ekranda yukarı yuvarlanır, "şimdi çık" hesabı yuvarlanmamış süreyle yapılır. Durak adı 84 KB'lık sayfadan değil arama ucundan okunur. Sayfanın açıkladığı "B işaretli" saat (araç yola çıkmadı ya da sinyali yok) canlı sayılmaz, planlanan saat olarak gösterilir. Gerçek bir B örneği görülemedi: ayrıştırma açıklamaya göre yazıldı, örnek bulununca `test/otobus.test.ts`'e eklenir.

## Hareketli arka plan
`src/arac/gok.js`: resimlerin üstündeki saydam WebGL2 tuvali yalnız gökyüzünü boyar: bulut akar, yıldız titrer. Arazi fotoğrafın kendisidir. 0.7.0'da otlar da fotoğraf bükülerek oynatılıyordu; kullanıcı bunu sahte buldu ve iptal etti, 3B ot önerisini de istemedi: geri getirilmez. Bulut hızı `ruz / 82`, hava başına `RUZGAR`. Açık gündüz göğünde kıpırdayan bir şey olmadığı için tuval kurulmaz. Panel açıkken, gizliyken ve Hareketi Azalt açıkken durur. Kullanıcı tek ayar istedi, ayrı ayrı değil.

## Obsidian incelemesi
Dizinin denetimi `eslint-plugin-obsidianmd` ile yapılır, her yeni sürüm yeniden denetlenir. İnceleme 0.4 sürümünü türsüz ve bütün depoda çalıştırıyor: 0.7.1 bu yüzden 6 hatayla kaldı, oysa 0.6 sürümü temiz diyordu. Yayından önce 0.4 ile de bakılır (`no-static-styles-assignment`, `no-unsanitized`). Hatalar engeller, uyarılar engellemez (`.js` dosyalarındaki tür uyarıları binlercedir). `eslint-disable` kullanılmaz. Kalması için:
- HTML yalnız `src/cizim.js` üzerinden yazılır (`htmlYaz`, `htmlKoy`, `svgYaz`): Obsidian'ın temizleyicisinden geçer. Temizleyicinin tanımadığı yeni bir öznitelik gerekirse oraya eklenir. Tarayıcı denemeleri gerçek DOMPurify kullanır, attığı her şey hata yazılır.
- `el.style.x = ''` ve `setProperty('--d', 'sabit')` yazılmaz: `removeProperty` ve `setCssProps`.
- Satranç motoru npm paketindedir (`stockfish`), depoya kopyası konmaz: denetim onu da tarıyor.
- `onclick`, `onerror` gibi öznitelik yazılmaz. Yüklenemeyen resim için `data-sil`.
- Zamanlayıcılar `window.` ile; belge için `c.ownerDocument` (eklenti ayrı pencerede açılabilir).
- JSON `src/veri/json.ts` ile okunur, `any` yok. Düzenli ifadede geriye bakış (`(?<=`) yok: iOS 16.4 öncesinde çöker.
- Ayar satırları `satirlar()` içinde: 1.13 ve sonrasında Obsidian çizer ve aramasında gösterir, öncesinde `display()`.

## Dil
Kaynak metin Türkçedir ve anahtarın kendisidir: `_t('{0} kart var', n)`. İngilizcesi `src/en.ts`'de, kurallar `src/dil.ts` başında. `test/dil.test.ts` eksik çeviriyi, `tasma.cjs` İngilizce ekranda kalan Türkçeyi yakalar. Modül düzeyinde `_t` çağrılmaz, dil o sırada seçilmemiştir.

## Açık işler
- Son yayın 0.9.0. Topluluk dizininde yayında: community.obsidian.md/plugins/pocket-home. BRAT artık gerekmez.
- iPhone'da doğrulanan: akort cihazı (keman), satranç botu, maçların gelmesi. Doğrulanacak: yeni sesler (kayıtlar kulakla dinlenmedi, ölçümle seçildi), haber görselleri, takım logoları, yüz renkleri, dosya listesi kısayolu, uyumlu tema, Album Gallery vitrinindeki düğmenin mağaza sayfasını açması.
- Telefonda doğrulanacak: gerçek Tasks, Kanban, TaskNotes, Templater ve Excalidraw ile uyum (yalnız taklitlerle denendi), İzmir ve İstanbul otobüsü (canlı yanıtlar bilgisayardan doğrulandı), İngilizce listenin ilk aramada açılma süresi, hareketli arka planın akıcılığı ve ısınma, kaydırarak silme, skorda yukarı aşağı kaydırma, tekrar kartında yana kaydırma, QR paylaşma, eğride parmakla gezinme, işaretlemede titreşim, sözlükte serif yazı.
- Gerçek eklentilerle denenmedi, yalnız taklitleriyle: Templater yazma sırası, Periodic Notes 1.0 denemesi, Spaced Repetition ayraçları, Excalidraw'ın ve Kanban'ın son sürümlerinin dosya biçimi, kısayoldan açılan pencerelerin telefonda öne gelmesi.
- `main.js` yaklaşık 14,8 MB (resim, model, motor, kelime listesi). Açılış yavaşsa önce resimler küçültülür.

## Canlı bilgi kartları
İsteğe bağlıdır; araç eklenmeden, yer isteyen kartta yer seçilmeden hiçbir istek gitmez. Yeni kart: `src/canli/<ad>.{js,css,en.ts}`, `src/veri/<ad>.ts`, `test/<ad>.test.ts`, `test/veri/<ad>.js`, `test/tarayici/<ad>.cjs`; `index.js` ve `en.ts`'e bir satır, README'deki "What it sends" tablosuna kaynağı.
- Ana ekran kartları 20 saniyede bir yeniden yazılır. Süren bir geçişin kesilmemesi için o öğeye içeriğini anlatan bir `data-sabit` anahtarı verilir, anahtar değişmedikçe öğe yerinde kalır, yalnız yüklenemeyip silinen resimleri yeniden konur (`bas`, ekran.js). Kartın kendi hareketi `kartTik()` ile yürür.
- Kullanıcının konumu, ili ve ilçesi depoya ya da testlere konmaz.
- Ayar dosyası yalnız kullanıcı bir şey seçince yazılır. Kartın kendi ürettiği kayıt (fiyat geçmişi gibi) `y.sakla()` ile cihazda durur; arka planda `y.kaydet()` çağrılırsa eşitlenen kasada öbür cihazın seçimi ezilir.
- Kullanıcının başlatmadığı çizim `ciz()` (ekran.js) ile istenir: yazarken, taşırken, düzenlerken, menü ya da zar açıkken bekler, engel kalkınca bir kez çizilir.
- `S.d` bütün görünümlerin ortak nesnesidir (`ayar.veri`), kopyalanmaz ve yerine yenisi konmaz. Dosya dışarıdan değişince `veriBirles` onu yerinde günceller; yarım yazı (`fm`) ve sayaç (`tm`) bu cihazın kalır.
- Formula 1 logoları `src/resim/l_<jolpica takım kimliği>.webp`: serbest dosyalardan, beyaza çevrilmiş. Racing Bulls'un serbest logosu yok, adı iki satır yazılır (`YAZI`). Williams amblemi CC BY-SA 4.0'dır, ekrandaki ve NOTICE'taki atıf kaldırılmaz. Pilot fotoğrafı denendi, kullanıcı vazgeçti: geri getirilmez. Resmî F1 stüdyo fotoğrafları izinsizdir, eklentiye ya da bir sunucuya konmaz.
- Bulunamayan veriler, sahtesi konmadı: Formula 1 canlı sıralama; Fab'ın fiyatı ve sıradakileri (sitesi otomatik okumayı yasaklıyor, yalnız Epic'in forum duyurusu okunur); ilçe ya da istasyon akaryakıt fiyatı ve yarınki zam; İstanbul'un tam nöbetçi listesi; bayram namazı saati.
- İzni belirsiz kaynaklar: sinemalar.com, nobetcieczane.org, EGO ve İETT (herkese açık, yazılı izin yok), maç kartındaki ESPN (şartları betikle erişimi yasaklıyor, izinli bir kaynak bulunursa değiştirilmeli).
- Telefonda denenmedi: pusula, arama ve harita düğmeleri, iPhone'dan EPDK isteği.
