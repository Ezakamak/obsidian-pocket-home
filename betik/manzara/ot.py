# Hareketli arka plan için otların kıpırdama haritası: src/resim/ot.webp. Açık: öndeki ot ucu, çok kıpırdar; siyah: dip, toprak, taş, dağ, hiç kıpırdamaz.
# Bütün saat ve hava resimleri aynı kareden çıktığı için tek harita hepsine uyar. Depo kökünden: python3 betik/manzara/ot.py
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as g,map_coordinates as al
W,H,U=645,1290,.45   # harita resmin yalnız alt bölümünü (U'dan aşağısını) tutar
a=np.asarray(Image.open('src/resim/F_yesil_acik_gun.webp').convert('RGB').resize((W,H),Image.LANCZOS)).astype('f4')/255
l=np.log(a@np.array([.35,.6,.05],'f4')+.02);y,x=np.mgrid[0:H,0:W].astype('f4');y=(y+.5)/H;x=(x+.5)/W
def yerel(k,b):  # çevresine göre parlaklık: öndeki sap ve uçlar parlak, aradaki dip koyu
    d=g(l,k)-g(l,b);return d/np.sqrt(g(d*d,b)+1e-4)
# yakındaki otlar iri, uzaktakiler ince: ölçek derinlikle karışır
u=np.clip((y-.5)/.4,0,1)
sap=yerel(.9,8)*(1-u)+yerel(2.0,16)*u;obek=yerel(4,22)*(1-u)+yerel(8,48)*u
h=1/(1+np.exp(-1.5*(.62*sap+.62*obek)))
# sap boyunca yumuşat: yükseklik sap üstünde değişirse düz sap rüzgârda dalgalı görünür. Yön, parlaklığın yapı tensöründen gelir.
gy,gx=np.gradient(g(l,1));A,B,C=g(gx*gx,3),g(gy*gy,3),g(gx*gy,3);th=.5*np.arctan2(2*C,A-B);gv=np.hypot(A-B,2*C)/(A+B+1e-6)
vx,vy=-np.sin(th),np.cos(th);i=vy<0;vx[i]*=-1;vy[i]*=-1;gv=np.clip((gv-.15)/.3,0,1);vx=vx*gv;vy=vy*gv+(1-gv);n=np.hypot(vx,vy)+1e-6;vx/=n;vy/=n
Y,X=np.mgrid[0:H,0:W].astype('f4');top=h.copy();say=np.ones_like(h);boy=6+34*u
for s in(1,-1):
    py,px,dx,dy=Y.copy(),X.copy(),vx*s,vy*s
    for k in range(1,41):
        py+=dy;px+=dx;q=[py,px];a_,b_=al(vx,q,order=1,mode='nearest'),al(vy,q,order=1,mode='nearest');z=np.sign(a_*dx+b_*dy);dx,dy=a_*z,b_*z
        ag=np.clip(boy-k,0,1);top+=ag*al(h,q,order=1,mode='nearest');say+=ag
h=top/say;h=np.clip((h-g(h,40))/(2.6*np.sqrt(g((h-g(h,40))**2,40))+.02)*.5+.55,0,1)
# kızıl toprak ve kuru dip
t=np.clip((g(a[...,0]-a[...,1],2.5)-.005)/.05,0,1)*np.clip((.42-g(a.mean(-1),2.5))/.08,0,1);h*=1-.8*t
h=.15+.85*h
ust=.488+.074*x;h*=np.clip((y-ust-.004)/.03,0,1)                    # çayırın üst sınırı
h*=1-np.clip(1.6-1.25*np.hypot((x-.855)/.085,(y-1.0)/.024),0,1)      # sağ alttaki taş
h=g(h,.8);Image.fromarray((h[int(U*H):]*255).clip(0,255).astype('u1')).save('src/resim/ot.webp',quality=60,method=6)
