Tarayıcı denemelerinde sayfaya yüklenen örnek yanıtlar. Her canlı kartın bir dosyası olur: `<kart>.js`.

```js
(globalThis.CANLI_VERI ??= {}).f1 = { /* kartın kayıtlı ayarı (y.D) */ };
(globalThis.CANLI_CEVAP ??= []).push((url, istek) => url.includes('jolpi') ? { /* gövde: nesne ya da metin */ } : undefined);
```

`{ __durum: 404, metin: '' }` durum kodu da verir. `undefined` "benim adresim değil" demektir. Veriler uydurmadır ve o anki tarihe (`Date.now()`) göre üretilir; kaynaklardan alınmış içerik, gerçek kullanıcı konumu ya da gerçek eczane bilgisi konmaz.
