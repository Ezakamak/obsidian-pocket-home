/* Plandaki iş satırları: günün işleri, başka nottan gelenler, takvim etkinlikleri ve gecikenler. Verisi kopru.ts'teki EkranGorev. */
import { _t, yer } from '../dil.ts';
/* bitiş saati başlangıcın altında küçük durur: dar ekranda yazıya yer kalır. Geceye sarkan etkinliğin son gününde yalnız bitişi vardır */
const aralik=t=>t.h?t.h+(t.b?`<small>${t.b}</small>`:''):t.b?'–'+t.b:'',
 onc=t=>t.on>1?`<em class="isn-p" role="img" aria-label="${t.on>2?_t('En yüksek öncelik'):_t('Yüksek öncelik')}">${t.on>2?'!!':'!'}</em>`:'';
/* Günün kendi notundaki işte satırın tamamı işaretler. Başka nottan gelende (ac) yuvarlak işaretler, yazı notu açar. Etkinliğin kutusu yoktur. */
export const isSatir=(t,esc,I,sag=aralik(t))=>{
 const alt=[t.not,t.son&&_t('son gün')].filter(Boolean).join(', '),ic=`<span>${onc(t)}${esc(t.t)}${alt?`<small>${esc(alt)}</small>`:''}</span><b>${sag}</b>`;
 if(!t.ac)return `<button class="rw" data-done="${t.id}" aria-pressed="${t.ok}"><i>${I('ok')}</i>${ic}</button>`;
 return `<div class="rw isn${t.ok?' ok':''}">${t.ol?`<i class="isn-e">${I('plan')}</i>`:`<button class="isn-o" data-done="${t.id}" aria-pressed="${t.ok}" aria-label="${_t('{0} bitti',esc(t.t))}"><i>${I('ok')}</i></button>`}<button class="isn-m" data-isac="${t.id}">${ic}</button></div>`};
const SINIR=5,ADIM=50;
/* Başlık açıp kapatır; seçim cihazlar arasında da kalır (S.d.gck). Liste elli elli açılır: binlerce satır bir kerede çizilirse telefon donar. S.gch gösterilen satır sayısıdır, plandan çıkınca sıfırlanır */
export const gecikenler=(l,S,esc,I)=>{
 if(!l.length)return'';
 const kapali=!!S.d.gck,n=S.gch||SINIR,g=l.slice(0,n),sonra=(S.gch||0)+ADIM,/* yıl yalnız karışabilecek kadar eskiyse */d=t=>{const g=new Date(t.d+'T12:00');return g.toLocaleDateString(yer(),{day:'numeric',month:'short',...(Date.now()-g<3e10?{}:{year:'numeric'})})};
 return `<button class="isn-b" data-gck aria-expanded="${!kapali}"><b>${_t('Geciken')}</b><span>${l.length}</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>${kapali?'':g.map(t=>isSatir(t,esc,I,d(t))).join('')+(l.length>SINIR?`<button class="isn-h" data-gch="${l.length>n?sonra:0}">${l.length<=n?_t('Kısalt'):l.length<=sonra?_t('Hepsini göster'):_t('Daha fazla göster')}</button>`:'')}`};
/* Ana ekrandaki kart: bitmemiş işler, saati geçmiş etkinlikler çıkarılır. Bitişi başlangıcından küçük olan (21:00-01:00) ertesi gün biter */
export const siradaki=l=>{const n=new Date(),s=`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;return l.filter(t=>!t.ok&&!(t.ol&&(t.b||t.h)&&(t.b||t.h)<s&&!(t.b&&t.b<t.h)))};
export const kartSatir=(t,esc,I)=>`<button ${t.ol?'data-m="plan"':`data-done="${t.id}" aria-label="${_t('{0} bitti',esc(t.t))}"`}><i${t.ol?' class="isn-e"':''}>${t.ol?I('plan'):''}</i><span>${onc(t)}${esc(t.t)}${t.h?`<small>${t.h}</small>`:''}</span></button>`;
