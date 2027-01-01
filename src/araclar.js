import {sesCal,sesHazir} from './ses.js';
import { _t } from './dil.ts';
import { satranc } from './satranc.js';
import { akort } from './akort.js';
import { sozluk } from './arac/sozluk.js';
import { kart } from './arac/kart.js';
import { metronom } from './arac/ritim.js';
import { hesap } from './arac/hesap.js';
import { gunluk } from './arac/gunluk.js';
import { liste } from './arac/liste.js';
import { komut } from './arac/komut.js';
/* Pocket Home araçları. Her araç: katalog kaydı + görünüm (view) + eylemler (act). */
const G=()=>({ders:_t('Ders'),gun:_t('Günlük'),oyun:_t('Oyun'),hesap:_t('Hesap ve ölçü')});
const T=()=>({
analiz:[_t('Satranç'),_t('Analiz, bot, 3B masa ve satranç saati'),'satranc',0,'oyun'],
liste:[_t('Listeler'),_t('Alışveriş, film, ne istersen'),'liste',0,'gun'],
doviz:[_t('Çevirici'),_t('Para, uzunluk, ağırlık, sıcaklık'),'doviz',0,'hesap'],
sozluk:[_t('Sözlük'),_t('Türkçe ve İngilizce kelimeler'),'sozluk',0,'hesap'],
komut:[_t('Kısayollar'),_t('Öbür eklentilerin komutları'),'komut',0,'hesap'],
kart:[_t('Tekrar kartları'),_t('Notlarındaki soru :: cevap satırları'),'kart',0,'gun'],
skor:[_t('Skor'),_t('Oyuncu ekle, dokunarak say'),'skor',0,'oyun'],
akort:[_t('Akort'),_t('Bağlama, gitar, ukulele, keman'),'akort',0,'hesap'],
metro:[_t('Metronom'),_t('Dokunarak hız bul'),'metro',0,'hesap'],
qr:[_t('QR kod'),_t('Yazıdan veya bağlantıdan'),'qr',0,'hesap']});
const IC={komut:'<path d="M13 3.500L5.500 13.500H11l-1 7 8.500-10.500H13z"/>',akort:'<path d="M8 3v6.500a4 4 0 008 0V3M12 13.500V21"/>',mik:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>',durdur:'<rect x="7" y="7" width="10" height="10" rx="1.500"/>',liste:'<path d="M9.500 6.500H20M9.500 12H20M9.500 17.500H20"/><path d="M3.800 6.500l1.200 1.200 2-2.400M3.800 12l1.200 1.200 2-2.400M4.200 17.500h1.600"/>',kart:'<rect x="3.500" y="7" width="13" height="13" rx="2.500"/><path d="M7.500 7V5.500a2 2 0 012-2H18a2.500 2.500 0 012.500 2.500v8.500a2 2 0 01-2 2h-2"/>',sozluk:'<path d="M4 17.500L8.500 6 13 17.500M5.500 14h6M20 12v5.500M20 14.800a2.700 2.700 0 11-5.400 0 2.700 2.700 0 015.400 0z"/>',doviz:'<path d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>',skor:'<rect x="3.500" y="6" width="17" height="12" rx="2.500"/><path d="M12 6v12M7.500 9.500v5M15.500 9.500h2v2.500h-2v2.500h2"/>',metro:'<path d="M9 3.500h6l3.500 17h-13zM7 15h10M12 15l6-9"/>',qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM17.500 17.500H20V20h-2.500zM20 14v.1M14 20v.1"/>'};
export const PHM={get tools(){return T()},icons:IC,get groups(){return G()},make(x){
const {S,esc,paint,toast}=x;
const sayi=v=>{let t=String(v??'').replace(/\s/g,'').replace('−','-');const a=t.lastIndexOf(','),b=t.lastIndexOf('.');if(a>=0&&b>=0)t=a>b?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'');else if(a>=0)t=t.replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');return /^-?(\d+\.?\d*|\.\d+)$/.test(t)?Number(t):NaN};
const num=sayi;
const D=S.d??={};const def={fm:{},
 kd:{},hd:{},hq:0,
 sk:[[_t('Biz'),0],[_t('Onlar'),0]],z3:1,mt:{b:100,on:false},qr:'',sz:''};
for(const k in def)D[k]??=def[k];
const inp=(k,ph,a='')=>`<input data-fm="${k}" aria-label="${ph}" placeholder="${ph}" value="${esc(D.fm[k]??'')}" autocomplete="off" ${a}>`,go2=(t,a,l,p,q='')=>`<button data-t2="${t}" ${a!==undefined?`data-a2="${esc(a)}"`:''} ${p!==undefined?`aria-pressed="${!!p}"`:''} ${q}>${l}</button>`,bar=(...b)=>`<div class="tb">${b.map(([t,l,p,a])=>`<button data-t2="${t}" ${a!==undefined?`data-a2="${esc(a)}"`:''} class="${p?'p':''}">${l}</button>`).join('')}</div>`,form=(id,h,l=_t('Ekle'))=>`<form data-form="${id}" class="fr">${h}<button class="sv">${l}</button></form>`;
const V={},A={},Q={},F={},after={},val={};

/* ---------------------------------------------------------------- tekrar kartları ve QR: arac/kart.js */
const addCard=(q,a)=>x.N.kartEkle(q,a);
kart({x,D,V,A,F,Q,val,after,inp,form});

/* ---------------------------------------------------------------- sözlük */
const szl=sozluk({x,D,V,A,F,val,after,addCard});

/* ---------------------------------------------------------------- hesap makinesi ve çevirici: arac/hesap.js */
hesap({x,D,V,A,Q,val,after,num});

/* ---------------------------------------------------------------- listeler ve skor: arac/liste.js */
const lst=liste({x,D,V,A,F,Q,val,after,inp,go2,form});

/* ---------------------------------------------------------------- kısayollar: arac/komut.js */
const kmt=komut({x,D,V,A,val});

/* ---------------------------------------------------------------- metronom: arac/ritim.js */
const mtr=metronom({x,D,V,A,after,val,bar,sesCal,sesHazir});

/* ---------------------------------------------------------------- bağlantı */
const gnl=gunluk(x);Object.assign(V,gnl.gorunum);Object.assign(A,gnl.eylem);Object.assign(F,gnl.form);A.ared=()=>{S.ared=S.ared?0:1;paint()};
A.hky=()=>{S.hky=S.hky?0:1;paint()};A.hks=q=>{const [ad,url]=q.split('\n');S.hky=1;x.N.kaynak(ad,url,!x.N.kaynaklar().some(k=>k.url===url));paint()};F.rss=()=>{let u;try{u=new URL((D.fm.rs||'').trim())}catch{u=null}if(!u||u.protocol!=='https:')return toast(_t('https ile başlayan bir adres yaz'));D.fm.rs='';x.N.kaynak(u.hostname.replace(/^www\./,''),u.href,true);S.hky=1;paint()};
/* otobüs durağı. S.bsh: numaranın aranacağı şehir, boşsa kayıtlı olan; S.bdu: kutuya yazılan numara, şehri gibi yalnız bu oturumda durur; S.dar: '' | ara: kullanıcının araması sürüyor | yuk: kayıtlı durağın hatları geliyor | yok | hata. Kayıtlı durak ancak yenisi bulununca değişir.
   dis: son işin sırası, daha eskisinin yanıtı atılır */
let dis=0;const durakSifir=()=>{dis++;S.bsh=S.dar='';S.bhs=null;delete S.bdu},
/* ekran açılınca kendiliğinden: yazılan numaraya dokunmaz */
durakYukle=()=>{const v=x.v(),h=x.N.durakHat,n=++dis;S.dar='';if(!v.durak||h?.kod===v.durak&&h.sehir===v.sehir)return;S.dar='yuk';x.N.durakYukle().then(o=>{if(n!==dis)return;S.dar=o==='var'||!o?'':o;x.durakCiz()})},
/* "Bitti"ye basmak ya da ekrandan çıkmak gönderilmiş aramayı durdurmaz; sonucu o ekranda görülmeyecekse bildirim söyler */
durakAra=(no,s)=>{const n=++dis;S.dar='ara';x.N.durakAra(no,s).then(o=>{if(n!==dis)return;S.dar=o==='var'||!o?'':o;if(o==='var'){S.bsh='';S.bhs=null;if(S.bdu?.trim()===no)delete S.bdu}else if(o&&(!S.bde||x.bolum()!=='bus'))toast(o==='yok'?_t('Durak bulunamadı'):_t('Servise ulaşılamadı'));if(!S.bde)durakSifir();x.durakCiz()})};
A.bde=()=>{S.bde=S.bde?0:1;if(S.dar==='ara')S.bhs=null;else{durakSifir();if(S.bde)durakYukle()}paint()};
/* şehir değişince süren arama bırakılır, yazılan numara kalır */
A.bsh=s=>{if(s===(S.bsh||x.N.otobusSehri()))return;if(S.dar==='ara')x.N.durakBirak();S.bsh=s;if(s===x.v().sehir)durakYukle();else{dis++;S.dar=''}paint()};
F.durak=()=>{const v=x.v(),s=S.bsh||x.N.otobusSehri(),n=(S.bdu??(s===v.sehir?v.durak:'')).trim();if(!/^\d{3,7}$/.test(n))return toast(_t('Durak numarasını yaz'));S.bde=1;S.bsh=s;S.bdu=n;durakAra(n,s);paint()};A.hat=k=>{x.N.hat(k);paint()};
A.sac=()=>{S.sac=S.sac?0:1;paint()};F.sehir=()=>{const q=(D.fm.sh||'').trim();if(q)x.N.yerAra(q).then(n=>{paint();if(n<1)toast(n<0?_t('Servise ulaşılamadı'):_t('Şehir bulunamadı'))})};A.ysec=i=>{D.fm.sh='';S.sac=0;x.N.yerSec(+i);paint()};
const sat=satranc({x,D,V,A,val,after,inp,go2,bar}),akr=akort({x,D,V,A,val,after});
return {view:V,val,after,sozluk:szl,liste:lst.LS,komut:kmt.calistir,tick(){mtr.tik();sat.tick()},sat,kapat(){dis++;mtr.dur();sat.kapat();akr.kapat();szl.kapat()},
 act(t,a){A[t]?.(a);x.N.aracVeri(D)},
 submit(id){F[id]?.();x.N.aracVeri(D)},
 input(e){if('cv' in e.dataset){D.cv.s[D.cv.t][+e.dataset.cv]=e.value;x.N.aracVeri(D);paint();return true}if(sat.input(e)){x.N.aracVeri(D);return true}const k=e.dataset.fm;if(k==='@du'){S.bdu=e.value;return true}if(k){if(k[0]!=='@')D.fm[k]=e.value;else{const n=k.slice(1);if(n==='sz')D.sz=e.value;else if(n==='cv')D.cv.n=e.value;else if(n==='qr')D.qr=e.value;else if(n.startsWith('sk'))D.sk[+n.slice(2)][0]=e.value;Q[n]?.()}}else if('bpmr' in e.dataset)mtr.hiz(e.value);else return false;x.N.aracVeri(D);return true},
 leave(){lst.ayril();kmt.ayril();sat.leave();akr.leave();szl.leave();D.kq=0;delete D.fm.ly;mtr.dur()}};
}};
