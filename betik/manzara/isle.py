import numpy as np,sys,os
from PIL import Image
from scipy.ndimage import gaussian_filter,label
from concurrent.futures import ProcessPoolExecutor
P=os.environ.get('MANZARA','manzara-kaynak/');C=P+'cikti/';os.makedirs(C,exist_ok=True)
lum=lambda a:a@np.array([.2126,.7152,.0722],'f4')
def tm(x):x=np.maximum(x,0);return ((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)).clip(0,1)**(1/2.2)
def doy(a,s):l=lum(a)[...,None];return np.maximum(l+(a-l)*s,0)
def yum(l,s):  # hızlı büyük bulanıklık
    k=max(1,int(s/6));q=np.asarray(Image.fromarray(l).resize((l.shape[1]//k,l.shape[0]//k),Image.BOX));return np.asarray(Image.fromarray(gaussian_filter(q,s/k)).resize(l.shape[::-1],Image.BICUBIC))
def maske(z):
    a=np.load(P+z+'.npy');a=a/np.median(a);h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');yy/=h;xx/=w
    if z=='yaz':
        l=gaussian_filter(np.log(lum(a)+1e-3),(2,2));bl=gaussian_filter(np.log(a[...,2]+1e-3)-np.log(a[...,0]+1e-3),(3,3));ufuk=.50+.05*xx
        # ufuk çizgisi: üstü parlak bulut, altı koyu ve mavi dağ; en iyi sürekli çizgi
        y0,y1=int(.271*h),int(.385*h);k=7;g=(l[y0-k:y1-k]-l[y0+k:y1+k])+.6*(bl[y0+k:y1+k]-bl[y0-k:y1-k]);n=y1-y0
        # altında gökyüzü kalmasın: çizginin altındaki en parlak yerler ceza
        g=g-3*((yy[y0:y1]<.350)&(xx[y0:y1]>.835));
        m=np.zeros_like(g);T=np.zeros(g.shape,int);m[:,0]=g[:,0];R=6
        for x in range(1,w):
            pad=np.pad(m[:,x-1],R,constant_values=-1e9);st=np.stack([pad[R+d:R+d+n]-.02*abs(d) for d in range(-R,R+1)]);b=st.argmax(0);m[:,x]=g[:,x]+st[b,np.arange(n)];T[:,x]=np.arange(n)+b-R
        c=np.zeros(w,int);c[-1]=m[:,-1].argmax()
        for x in range(w-1,0,-1):c[x-1]=T[c[x],x]
        np.save(P+'cizgi.npy',c+y0);cf=(c+y0).astype('f4');cs=gaussian_filter(cf,26);u=np.clip((np.arange(w)/w-.80)/.04,0,1);sy=(gaussian_filter(cf,1.2)*(1-u)+cs*u+5)[None,:]/h;al=np.clip((yy-sy)*h/3+.5,0,1)
        uz=np.clip((ufuk-yy)/.02,0,1)          # çayırın arkası: uzak dağ
        cok=np.clip((.425-yy)/.05,0,1)*uz       # en arkadaki zirve
    else:
        # gökyüzünü pürüzsüz bir yüzey olarak kestir
        yy2=yy*2;q=np.stack([np.ones_like(xx),xx,yy2,xx*xx,xx*yy2,yy2*yy2,xx*yy2*yy2,yy2**3,xx*xx*yy2],-1);sec=(yy<.17)|((yy<.30)&(a[...,2]>.62*np.median(a[:200,:,2])));sec[::1]&=(np.random.default_rng(0).random(sec.shape)<.04)
        for _ in range(4):
            K=[np.linalg.lstsq(q[sec],np.log(a[...,k][sec]+1e-3),rcond=None)[0] for k in range(3)];S=np.exp(np.stack([q@v for v in K],-1)).astype('f4');sec&=lum(np.abs(a-S))/lum(S)<.08
        d=lum(np.abs(a-S))/lum(S);al=np.clip((d-.07)/.30,0,1);al[yy>.45]=1
        lb,n=label(al>.12);al[(lb!=lb[-1,0])]=0
        a=np.where(al[...,None]>.03,np.maximum((a-(1-al[...,None])*S)/np.maximum(al[...,None],.12),.0),a)
        uz=np.clip((.485-yy)/.01,0,1);cok=uz*0
    return a.astype('f4'),al.astype('f4'),uz.astype('f4'),cok.astype('f4')
# gökyüzü pozu, renk; yer: poz, renk, doygunluk, yerel karşıtlık, pus (yakın dağ, zirve)
Z={'acik_safak':(.19,(1.12,.96,.95),.17,(1.14,.96,.92),.95,1.15,.16),'acik_gun':(1.5,(.95,1,1.05),.235,(1.07,1.0,.84),1.12,1.18,.06),'acik_aksam':(.15,(1.18,.95,.86),.18,(1.25,.95,.74),1.05,1.25,.12),'acik_alaca':(.075,(1.0,.95,1.05),.085,(.95,.90,1.22),.85,1.1,.18),'acik_gece':(.21,(.52,.78,1.42),.072,(.64,.90,1.52),.55,1.28,.10),
'az_safak':(.18,(1.05,.97,.97),),'az_gun':(1.55,(1,1,1),),'az_aksam':(.34,(1.08,.97,.92),),'az_alaca':(.30,(.9,.92,1.12),),'az_gece':(.20,(.62,.86,1.35),),
'kapali_safak':(.27,(1.05,.95,.92),.135,(1.03,.97,.97),.75,1.0,.34),'kapali_gun':(.36,(.98,1,1),.19,(.98,1.0,1.0),.85,1.05,.30),'kapali_aksam':(.24,(1.08,.93,.88),.12,(1.08,.95,.92),.75,1.0,.36),'kapali_alaca':(.14,(.78,.88,1.15),.085,(.80,.92,1.25),.65,1.,.36),'kapali_gece':(.085,(.62,.80,1.25),.055,(.62,.88,1.45),.45,1.,.30)}
def gok(k):
    f='gok_'+('kapali_gun' if k[:3]=='kap' else k)+'.npy';p=Z[k];return doy(np.load(P+f).astype('f4')*p[0],{'acik_safak':1.45,'acik_aksam':1.45,'acik_gun':1.05,'az_safak':1.3,'az_aksam':1.25,'acik_alaca':1.1}.get(k,1))*np.array(p[1],'f4')
def kaydet_gok(k):
    g=gok(k);
    if k=='acik_gece':g=doy(g,.6)*np.array((.75,.95,1.25),'f4')
    i=(tm(g)*255);i=(i+np.random.default_rng(1).normal(0,.8,i.shape)).clip(0,255).astype('u1');Image.fromarray(i).save(C+f'F_sky_{k}.png');return k
def yer(z,k,a,al,uz,cok):
    _,_,ex,rk,sat,kon,pus=Z[k];l=lum(a);b=a.copy()
    if z=='yaz':
        h=np.array((.50,.60,.92),'f4')*(.80*cok+.27*uz*(1-cok))[...,None]*.9;b=np.maximum(b-h,b*.18)*(1+.10*cok+.30*uz)[...,None]   # mavi pusu sök
        b*=np.array((1.10,1.0,1.02),'f4');b=b+(doy(b,.35)*np.array((.95,1,1.08),'f4')-b)*cok[...,None]
    else:
        b*=np.array((1.02,1.0,.92),'f4')
        if k!='acik_aksam' and k!='acik_safak':b=doy(b,.5 if k!='acik_gun' else .42)
        if k=='acik_gun':b*=np.array((.93,1.0,1.12),'f4')
    L=lum(b);Y=yum(L,60 if z=='yaz' else 40);r=np.clip(L/np.maximum(Y,1e-3),.02,12);kk=kon if z=='yaz' else {'acik':1.0,'kapali':.62}[k.split('_')[0]]*(.75 if k[-4:]=='gece' else 1)
    b=b/np.maximum(L,1e-4)[...,None]*(np.minimum(Y,2.2)*r**kk)[...,None]
    e=ex*(1. if z=='yaz' else 1.35);b=doy(b*e,sat)*np.array(rk,'f4')
    g=gok(k)
    if k=='acik_gece':g=doy(g,.6)
    hh,hw=g.shape[:2];hz=g[int(.30*hh):int(.42*hh)].reshape(-1,3).mean(0)
    if k[-5:]=='alaca':hz=doy(hz[None],.35)[0]*.6
    t=(pus*(uz*.75+cok*1.3)).clip(0,.8)[...,None]*(1 if z=='yaz' else .45);b=b*(1-t)+hz*t*.9
    v=tm(b);Image.fromarray(np.dstack([v*255,al*255]).round().clip(0,255).astype('u1'),'RGBA').save(C+f"F_{'yesil' if z=='yaz' else 'kar'}_{k}.png",compress_level=1);return k
def zem(q):
    z,ks=q;m=maske(z);[yer(z,k,*m) for k in ks]
if __name__=='__main__':
    sec=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1] else list(Z);ks=[k for k in sec if len(Z[k])>2]
    with ProcessPoolExecutor(4) as e:
        j=[e.submit(kaydet_gok,k) for k in sec]+[e.submit(zem,(z,ks[i::2])) for z in('yaz','kis') for i in range(2)];[x.result() for x in j]
    L=[(s,z) for z in('yesil','kar') for s in sec if len(Z[s])>2]
    g_=[k for k in sec if k[:2]=='az']
    if g_:
        oa=Image.new('RGB',(400*len(g_),800))
        for i,k in enumerate(g_):
            g=Image.open(C+f'F_sky_{k}.png').crop((322,0,1612,2580));f=Image.open(C+f"F_yesil_acik_{k[3:]}.png");g.paste(f,(0,0),f);oa.paste(g.resize((394,788)),(i*400,0))
        oa.save(P+'../mm2.png')
    n=max(1,len(L)//2);o=Image.new('RGB',(n*400,2*800))
    for i,(k,z) in enumerate(L):
        g=Image.open(C+f'F_sky_{k}.png').crop((322,0,1612,2580));f=Image.open(C+f'F_{z}_{k}.png');g.paste(f,(0,0),f);o.paste(g.resize((394,788),Image.LANCZOS),(i%n*400,i//n*800))
    o.save(P+'../mm.png')
