# Canlı kartların kaynak notları

Kaynak neden seçildi, nerede yanıltıyor, ne zaman bakım ister. Ortak sözleşme `index.js` başındadır. Bir kaynağın robot denetimi, giriş duvarı ya da şartı aşılmaz; olmayan veri uydurulmaz, ekranda söylenir.

## Namaz vakitleri

**Kaynak sırası** (src/veri/namaz.ts, vakitCek)

- Önce Diyanet'in ilçe sayfası sorulur (yaklaşık 370 KB, süre sınırı 30 sn). 9 saniyede gelmezse beklerken İmsakiyem API de sorulur. İkisi de olmazsa ezanvakti.emushaf.net, o da olmazsa telefonda hesap.
- Hesaplanan vakit kartta ve ekranda "Hesaplanan vakit" yazar; kaynak satırı "telefonda hesaplandı, Diyanet verisi değildir" der.
- Yıllık tablo yaklaşık 9 KB tutar ve 30 günde bir yenilenir. Yedekten geldiyse ya da bitmesine 12 günden az kaldıysa 5 günde bir, son 4 günden azında her gün denenir.

**Tuzaklar**

- Bilinmeyen ilçe numarasında başka şehrin sayfası gelebiliyor. "var ilceId" istenen numarayla aynı değilse ya da 365 gün çıkmazsa sayfa reddedilir.
- Ay adlarında sayısal HTML kodu var (Eyl&#252;l), önce çözülür.
- Aralık sonunda yıllık tablo yeni yıla geçiyor, bugün yalnız aylık tabloda kalıyor; ikisi birleştirilir.
- Kuzeyde yatsı gece yarısından sonra olabilir (Bergen), bu yüzden dünün satırına da bakılır. İkindi öğleyle aynı olabilir (Tromsø).
- İmsakiyem'in 100000 ve üstü numaraları kendi kopyalarıdır, vakitleri il merkezinden gelir; ekranda belirtilir.
- Kaynaktaki bazı konumlar yanlış (Guyana'daki New Amsterdam, New York'un konumunu taşıyor). "low" ve "fuzzy" konumlar ile ülkenin saat dilimine uymayanlar atılır, yer adıyla Open-Meteo'ya sorulur. O da bulamazsa ve ülkede birden çok saat dilimi varsa telefonun saati kullanılır.

HİCRİ TAKVİM: Diyanet'in ilan ettiği ay başları 2025-2035 için gömülü. Dışında tarih yazılmaz. 2035'ten önce AYBAS dizisi uzatılmalı.

RAMAZAN: ramazan() ilk orucun önceki akşamından son iftara kadar değer döner. "İftar" adı ve sarı saatler yalnız Ramazan gününün satırında çıkar.

PUSULA: İzin dokunuşun içinde istenir, 2,5 saniyelik süre izin penceresi kapanınca başlar. iOS yönü bilmeyince doğruluğu -1 yolluyor, o zaman eski yön silinir. Kadran olaylarla döner, ekran yeniden çizilmez. WMM2025 katsayıları 2030'da yenilenmeli (betik/namaz_sapma.mjs).

BETİK: betik/namaz_yer.mjs ülke ve il numaralarını iki İmsakiyem listesinden üretir, İsrail'i (205) elle ekler çünkü aynada yok.

## Nöbetçi eczane

**Kaynak kararı**

- Tek kaynak: https://nobetcieczane.org/{il}. Şüphecinin karşılaştırmasında 15 oda listesindeki 323 eczanenin 312'si burada da vardı.
- Oda sitelerinin 38'i tek sunucuda ve o sunucu bazı adreslere 403 veriyor. Bu yüzden okunmuyorlar, yalnız bağlantı veriliyor.
- Kullanım dayanağı, sitenin KVKK sayfasındaki "genel kullanıma açıktır" sözü ve robots.txt. Yazılı lisans yok. Şüpheci, yayından önce iletisim@nobetcieczane.org adresinden yazılı onay istenmesini öneriyor.

**Nasıl çalışıyor** (src/veri/eczane.ts)

- Yalnız il sayfası istenir, ilçe telefonda süzülür. Boş ilçe sayfası komşu ilçelerin eczanelerini listelediği için ilçe sayfası kullanılmaz.
- Kartlar data-eczane-* özniteliklerinden okunur. Sayfanın ayrıca yazdığı numberOfItems'tan az kart okunursa sonuç null olur (biçim değişmiş sayılır). Sıfır satır da null'dur.
- Nöbet günü Türkiye saatiyle 09.00'da değişir (sabit UTC+3). Her gecenin listesi ayrı adla saklanır: liste/<plaka>/<gün>. Başka gecenin listesi reddedilir.
- 1 Ocak 00.06'da dört ilde (Adana, Ankara, İstanbul, İzmir) bakıldı: site hâlâ 31 Aralık gecesini veriyordu. Sabah hangi saatte yeni listeye geçtiği bilinmiyor.

**Saatler**

- Bir ilin bütün satırları 19.00-09.00 ise bu kaynağın varsayılanı sayılır ve "Saat belirsiz, arayıp sorun" yazılır (saatsiz: 1). Taramada 19 il böyleydi: Adana, Antalya, Gaziantep, İstanbul, Van bunlardan.
- Örnek: Karaman'da oda bir eczaneye 18.00, birine 23.59 kapanış yazarken bu kaynak hepsine 09.00 diyordu.
- Üst bölümdeki bitiş saati gece boyu açık olanlardan alınır (Kayseri'de çoğu 01.00'de kapanıyor).

İSTANBUL: 39 ilçenin 14'ünde kayıt var, 46 eczane. Bağımsız bir haber listesinde aynı gece 37 ilçede 118 eczane vardı. Ekranda ve ilçe seçiminde bu söyleniyor; oda bağlantısı doğrudan seçili ilçeyi açıyor (?ilce=numara).

**Tuzaklar**

- Öznitelik değerinde ">" geçebilir; kart ifadesi bunu hesaba katar.
- Yazım yanlışları ("Ünıversıte", "Ugur") kaynaktan geliyor, karışık yazılmış metne dokunulmuyor.
- Saklanan biçim değişirse eczane.js içindeki bicim artırılmalı.
- Samsun, Hatay, Osmaniye, Niğde ve Zonguldak odalarının robots.txt dosyası yapay zekâ tarayıcılarını yasaklıyor; bu sitelere buradan otomatik deneme yapılmamalı.

## Akaryakıt

KAYNAK: Yalnız EPDK SOAP (POST https://lisansws.epdk.gov.tr/services/..., başlık SOAPAction: "genelSorgu", tırnaklar dahil). Üç servis: bildirimPetrolAkaryakitFiyatlari sorgu 72 (il kodu), bildirimLPGTarife sorgu 54 (GG/AA/YYYY + il kodu), bildirimPetrol8FirmaBulten sorgu 71 (GG/AA/YYYY, Türkiye ortalaması).

**Tuzaklar**

- Tarih sıfırla iki haneli olmalı (01/01/2027). Yanlış biçimde sunucu yanıt vermeden asılı kalıyor; süre sınırı 25 sn, kendiliğinden tekrar yok.
- İstanbul 341 Anadolu, 342 Avrupa. 34 boş döner, listede yok.
- Servis başına dakikada bir sorgu. src/canli/yakit.js içindeki KAPI bunu her servis için ayrı tutar, son istek anları istek giderken cihazdaki geçmişe (sn) yazıldığı için uygulama kapanıp açılınca da geçerlidir. Bağlantı gelince ya da uygulama öne gelince hata beklemesi kısalır, dakika kuralı kısalmaz (uyan). Hatada ara en çok 15 dakikaya uzar. İlk açılışta dünün verisi yaklaşık bir dakika, dört haftalık eğri birkaç dakika sonra dolar.
- Benzin/motorin yanıtındaki Tarih bir gün geriden gelir (31 Aralık'ta 30 Aralık yazıyordu). gecerli() etikete bir gün ekler, okunduğu günü geçirmez. Tarih ekrana geçerlilik günü diye yazılmaz. Etiketin gece kaçta ilerlediği canlı olarak görülmedi.
- Bugünün LPG listesi alınamazsa sıradaki istek dünkü listeye gider ve fiyat "LPG fiyatı 31 Aralık gününden" notuyla gösterilir.
- Yakıt adları tam eşleşir; "(Etanol...)", "(Diğer)" türleri alınmaz. En yeni tarihten 3 günden eski satırlar atılır (yanıtta yıllar öncesinden satır var).
- Ortancadan benzin/motorinde %5, LPG'de %12'den çok sapan bildirim gösterilmez; dipnot bunu söyler. İstanbul'da SOCAR ve Hazar'ın %6 yüksek bildirimi açıklanamadı, bu kuralla gizli kalıyor.
- "T" Türkiye Petrolleri'dir (şirketin kendi listesiyle karşılaştırıldı). LPG'de marka yerine unvan gelir: Güzel Enerji = TotalEnergies ve M Oil. 342 yanıtında Güzel Enerji satırı olmayabilir. Opet LPG bildirmiyor.
- "İl geneli" markaların ortancasıdır.

DEĞİŞİM OKLARI: Cihazda markanın dünkü okuması varsa kendi değişimi, yoksa EPDK bülteninden Türkiye ortalaması; hangisi olduğu kutuların altında yazar. Geçmiş cihazda (y.sakla('gecmis')) gün aralıkları halinde, en çok 60 gün. İl değişince yalnız eski ve yeni ilin geçmişi kalır.

y.D ALANLARI (eşitlenir): il, mk (marka), yk (yakıt), lt (litre). GEÇMİŞ ALANLARI (yalnız cihazda, eşitlenmez): tr (Türkiye ortalaması), gc (marka geçmişi), lg (LPG geçmişi), sn (son istek anları). 0.6 ve öncesinin ayardaki geçmişi ilk açılışta taşınır.

TASARIM: Fiyat yazıları kutu genişliğine göre küçülür (container query, cqw). 320 px ekranda ve 100 TL üstü fiyatta kırpılma böyle düzeldi; ortak duzgun() ölçüsü gizli taşmayı görmediği için yakit.cjs ayrıca kırpılmayı ölçer. Logo yok, renkli baş harf var. "İlini seç|yakıt" ve "İl ara|yakıt" anahtarları eczane kartının İngilizcesiyle çakışmasın diye ek aldı.

## Formula 1

**Kaynaklar**

- Takvim: sportstimes/f1, önce raw.githubusercontent, olmazsa jsDelivr. 2026 ve 2027 eklentiyle gelir, bağlantı yokken de saatler görünür. 404 "o yılın takvimi henüz yok" demektir, hata değildir. Biten gömülü sezon (son yarış + 14 gün) yeniden istenmez.
- Sonuç ve puan: Jolpica. Yıl hep açıkça yazılır, "current" kullanılmaz.
- Antrenman ve sprint sıralaması sonuçları yalnız OpenF1'de var. Önce oturum listesi, sonra sonuç ve sürücüler istenir. Oturum bitiminden 35 dk geçmeden sorulmaz, çünkü oturum sırasında anahtarsız sorguya kapalıdır.
- ESPN kullanılmadı: sahibinin şartları betikle erişimi yasaklıyor.

**Tuzaklar**

- Sonuçlar yarışa tur numarasıyla değil tarihle bağlanır (1,5 gün pay). Depo adında tur numarası da var; takvimde numara değişirse eski boş yanıt kalmaz.
- Puan tablosundaki takım listesinin son ögesi sürücünün şimdiki takımı olmayabilir; son yarış sonucundaki takım alınır.
- Sprint süresi 60 dk sayılır, kaynağın 30 dakikası kısa kalıyor.
- "Şu an" yalnız takvime göre yazılır; ertelenen ya da durdurulan oturumu kart bilmez.
- 2026'nın 16. yarışı gerçekten "Bahreyn GP (Malezya)", Sepang'da koşuldu; iki kaynak da doğruluyor.

**Yapı**

- Yarış ayrıntısı `ayarlar()` yuvasında çizilir; geri düğmesi ve başlık bu sayede kendiliğinden çalışır. Bu karta gerçek bir ayar eklenirse ayrıntı başka yere taşınmalı.
- Ana ekran kartı yalnız takvimi, bir de yarış bittikten sonra sonucu ister. Puan durumu, kazananlar ve antrenmanlar ekran açılınca istenir.
- MIT lisans metni `src/veri/f1.ts` başındaki `/*! */` yorumunda; derlenince `main.js` içinde kalıyor, denendi.

**Yıllık bakım**

- 2028 takvimi yayımlanınca `betik/f1_veri.mjs` içindeki YILLAR'a 2028 ekle ve `node betik/f1_veri.mjs` çalıştır. Yapılmazsa takvim ağdan yine gelir, yalnız çevrimdışı görünmez.
- Takım renkleri 2026'nındır; Mart 2027'deki ilk yarıştan sonra gözden geçir. Tanınmayan takım gri görünür.
- Yeni bir pist ya da yarış adı çizimsiz ve İngilizce adıyla görünür, bozulmaz.

## Sinema

Kaynaklar
- Ana kaynak m.sinemalar.com/mobileweb (düz HTML). Adresler numarayladır; ada göre kurulan yanlış adres sitede sonsuz yönlendirmeye girer.
- İzin durumu "hoş görülüyor, verilmiş değil". Bu yüzden toplu tarama yok, sayfa yalnız açılınca istenir. Önbellek: listeler 6 ile 24 saat, film 24 saat, seans ve salon 1 saat. Kaynak adı ve bağı her ekranın altındadır.
- İkinci kaynak Bakanlığın film sınıflandırması (KTB): anahtarsız ama belgesiz. Yalnız film açılınca sorulur, 7 gün saklanır, gelmezse sessiz kalır. Önce özgün adla, sonra Türkçe adla aranır. Ad birebir aynı olmalı; ayrıca yönetmen, o bilinmiyorsa vizyon yılı tutmalı. Boş gövdeyle arama yapılmaz, yanıt gelmiyor. KTB'nin tarihi kullanılmaz.
- TMDB eklenmedi.

Tuzaklar
- "eşleşen bir seans bulunmamaktadır" yazısı her seans sayfasında var. "Seans yok" için yalnız "gösterimde olan seansı bulunmuyor" ve "seans bilgisi bulunmuyor" sayılır.
- Vizyon listesi <aside> öncesinde, Yakında listesi platforms-results öncesinde kesilir (sonrası dijital yayınlar).
- "Yeniden Vizyona Girdiği Tarih" yazan film "Yeni" sayılmaz, ilk vizyon yılıyla gösterilir.
- Sitede süresi girilmemiş filmlere aynı sayı basılıyor. Vizyon listesinde üç filmde birden görünen süre gizlenir, KTB süresi varsa o kullanılır. Rastlantıyla gerçek bir süre de gizlenebilir.
- Salon listesindeki data-town alanı ilçe ile semti karıştırıyor, bu yüzden orada süzgeç yok, arama var. Film seanslarındaki ilçe süzgeci adresin sonundan okunur, emin değilse boş kalır.
- 05:00'ten önceki saat önceki günün programına aittir. Gece 00:00'dan sonra önceki günün kalan gece seansları listeden düşer.
- Kıbrıs bölgesi (102) Asia/Famagusta diliminde, diğerleri Europe/Istanbul.
- Bugünün seansları bittiyse yarın seçili gelir. 31 Aralık'ta gerçek veride son seans 20:15'ti.
- Saklanan biçim değişirse ilgili y.oku çağrısında bicim artırılmalı.

Durum
- y.D = { bolge, ad, sev: [salon numaraları] }. y.T.yol ekran içi gezinme yığınıdır.
- Şehirsiz de çalıştığı için modülde hazir() yok; bilerek böyle.
- İlk gerçek seans yanıtı küçültülünce yaklaşık 40 KB, diğer kayıtlar 15 KB altında.

## Ücretsiz oyunlar (Epic Games, Fab)

Kaynaklar:
- Oyunlar: mağazanın belgesiz `freeGamesPromotions` ucu. Hatalı istekte de HTTP 200 verir; ölçü `elements` dizisinin gelmiş olmasıdır. Geçerli yanıtta da `errors[]` bulunabilir.
- `discountPercentage` ödenecek yüzdedir, yalnız 0 ücretsizdir. Aynı teklif iki listede ve birkaç kez gelebilir. Şimdi ya da sıradaki ayrımı cihaz saatine göre yapılır.
- `originalPrice` 0 ise fiyat bilinmiyordur (tatil hediyeleri). O zaman yalnız ayrıntı ekranında GamerPower'a sorulur: ad birebir tutmalı, dolar olarak ve "ABD fiyatı" diye yazılır, kaynak satırında bağlantısı durur. Bağlantı şart olduğu için bu fiyat ana ekran kartında gösterilmez.
- Mağaza bağlantısı sırası: `offerMappings`, `productSlug`, `catalogNs`. `urlSlug` kullanılmaz. Paketlerde yol `bundles/`. Ad yoksa ücretsiz oyunlar sayfası açılır.
- Kapaklar `?quality=medium&resize=1&w=…` ile küçültülerek istenir (1080 genişlik yaklaşık 87 KB). Depoda kapak ve Epic/Fab logosu yoktur.
- Fan Content Policy 1.10 gereği uyarı metni ekranın altında İngilizce aslıyla durur, çevrilmez.

Fab:
- fab.com'a istek atılmaz: otomatik okumayı yasaklıyor. Okunan yer Epic'in forum konusu 2738884 (`/t/2738884/9999.json`).
- Son iki duyuru saklanır, çünkü yenisi bazen eskisi bitmeden yayımlanır. İki tarih de okunmalıdır; okunamayan duyuru yok sayılır.
- Tarih iki biçimde gelir: UTC yazılı etiket ya da "October 6, 2026 10:00 AM ET" (New York saati, yaz saati hesaplanır).
- Duyuru üç günden eskiyse duyurular bölümünde yeni konu aranır ve numarası sonuçla saklanır. Konu cevaplara açıksa yalnız konuyu açanın ve Epic çalışanının gönderisi kabul edilir.

Tazelik:
- Oyunlar 6 saat. Başlangıç ya da bitişten 2 dakika sonra hemen; yeni oyun gelmediyse ya da sürprizin adı açılmadıysa 6 saat boyunca 20 dakikada bir.
- Fab 24 saat. Bitince iki saat sonra bir kez, sonra 12 saatte bir.
- `y.oku` önce `taze: Infinity` ile çağrılır: istek göndermeden eldeki sonuca bakılır, tazelik ona göre hesaplanır.

Çizim:
- Kapaktaki oyun logosu yatayda çoğu kez altta, dikeyde üstte. Bu yüzden kartta yatay resim biraz büyütülüp üstten hizalanır, küçük kartta etiket altta durur.
