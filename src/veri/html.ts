/* Sayfadan okuyan ayrıştırıcıların ortak parçaları: varlık çözme, etiket temizleme, Türkçe yer adı karşılaştırma. */
const AD: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü', acirc: 'â', Acirc: 'Â', icirc: 'î', Icirc: 'Î', ucirc: 'û', Ucirc: 'Û', scedil: 'ş', Scedil: 'Ş', gbreve: 'ğ', Gbreve: 'Ğ', inodot: 'ı', Idot: 'İ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', bull: '•', middot: '·', deg: '°', eacute: 'é', Eacute: 'É', egrave: 'è', aacute: 'á', oacute: 'ó', iacute: 'í', ntilde: 'ñ', szlig: 'ß', auml: 'ä', Auml: 'Ä' };
/** &amp;, &#305;, &#x131; ve adıyla yazılmış Türkçe harfler. */
export const varlik = (s: string): string => s.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z]{2,8}));/g, (t, o?: string, x?: string, a?: string) => { if (a) return AD[a] ?? t; const n = o ? +o : parseInt(x!, 16); return n > 0 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ''; });
/** Etiketleri atar, varlıkları çözer, boşlukları toplar. */
export const duz = (h: string): string => varlik(h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ')).replace(/[^\S\n]+/g, ' ').replace(/ ?\n[\n ]*/g, '\n').trim();
/** "ŞANLIURFA (Merkez)" → "sanliurfa-merkez". Yer adı karşılaştırması ve adres parçası için. */
export const sade = (s: string): string => s.toLocaleLowerCase('tr').replace(/[çğıöşüâîûé]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u', é: 'e' })[c]!).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** "KADIKÖY" → "Kadıköy". */
export const baslik = (s: string): string => s.toLocaleLowerCase('tr').replace(/(^|[\s\-/(.,])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('tr'));
