import numpy as np,glob,os
from PIL import Image
from isle import *
R=os.environ.get('DEPO','./')+'src/'
SEC=os.environ.get('SEC','').split(',') if os.environ.get('SEC') else []
def fg(f):
    i=Image.open(f);n=os.path.basename(f)[:-4]
    if '_sky_' in n:
        g='gece' in n;i=i.resize((1620,2160) if g else (1080,1440),Image.LANCZOS);i.save(R+f'resim/{n}.webp',quality=80,method=6)
    else:i.save(R+f'resim/{n}.webp',quality=72,alpha_quality=85,method=6)
def pano(q):
    z,k=q;a=np.nan_to_num(np.load(P+z+'_pano.npy').astype('f4'),posinf=60).clip(0,60);h,w=a.shape[:2];med=np.median(np.load(P+z+'.npy'));a/=med
    a=np.roll(a,int(w*(.457-(66 if z=='yaz' else 320)/360)),1);_,_,ex,rk,sat,kon,pus=Z[k];kap=k[:3]=='kap';ge=k[-4:]=='gece'
    if z=='kis' and k not in('acik_aksam','acik_safak'):a=doy(a,.08 if kap else .5 if k!='acik_gun' else .7)*np.array((.95,1,1.08),'f4')
    if z=='kis' and (ge or kap):a=np.minimum(a,3.0)
    L=lum(a);b=a*(ex*(1.35 if z=='kis' else 1.)*(.8 if z=='yaz' else 1));sk=(np.mgrid[0:h,0:w][0]<h*.5)[...,None]
    if z=='yaz':
        # sırt çizgisi: üstü parlak gökyüzü, altı koyu arazi olan en iyi sürekli çizgi. Gökyüzü aşağı, arazi yukarı birkaç piksel uzatılıp yumuşak kenarla birleştirilir.
        f={'acik_gun':.6,'acik_safak':.6,'acik_aksam':.42,'acik_alaca':.42,'acik_gece':.13,'kapali_gun':.36}[k];sc=w/2560;y0,y1=int(.385*h),int(.512*h);kk=max(2,round(3*sc));l=gaussian_filter(np.log(lum(a)+1e-3),(1.2*sc,1.5*sc));bl=gaussian_filter(np.log(a[...,2]+1e-3)-np.log(a[...,0]+1e-3),(2*sc,2*sc))
        G=(l[y0-kk:y1-kk]-l[y0+kk:y1+kk])+.6*(bl[y0+kk:y1+kk]-bl[y0-kk:y1-kk]);n=y1-y0;G=np.concatenate([G[:,-w//8:],G,G[:,:w//8]],1);W=G.shape[1];R_=6;m=G[:,0].copy();T=np.zeros(G.shape,'i4');idx=np.arange(n)
        for x in range(1,W):
            pad=np.pad(m,R_,constant_values=-1e9);st=np.stack([pad[R_+d:R_+d+n]-.03*abs(d) for d in range(-R_,R_+1)]);q_=st.argmax(0);m=G[:,x]+st[q_,idx];T[:,x]=idx+q_-R_
        c=np.zeros(W,int);c[-1]=m.argmax()
        for x in range(W-1,0,-1):c[x-1]=T[c[x],x]
        c=c[w//8:w//8+w]+y0;xs=np.arange(w);u=max(2,round(3*sc));go=b*f;go=doy(go,.4) if k=='acik_gece' else go;ye=b.copy();yy=np.arange(h)[:,None]
        for d in range(-u,h//40):ye_=c+d;go[ye_.clip(0,h-1),xs]=go[(c-u-1),xs]
        for d in range(-h//40,u+1):ye[(c+d).clip(0,h-1),xs]=ye[(c+u+1),xs]
        al=np.clip((gaussian_filter(c.astype('f4'),1.0)[None]-yy)/(1.6*sc)+.5,0,1)[...,None].astype('f4');b=go*al+ye*(1-al)
        # ovadaki parlak pus
        pu=np.clip((gaussian_filter(L,1.5)-1.5)/1.2,0,1)[...,None]*((yy>h*.495)&(yy<h*.545))[...,None]*(xs>w*.84)[None,:,None]*(yy>c[None]+u)[...,None];b=b*(1-pu*(1-f))
    b=doy(b,sat)*np.array(rk,'f4');Image.fromarray((tm(b)*255).astype('u1')).resize((2560,1280),Image.LANCZOS).save(R+f"satranc/N_{'yesil' if z=='yaz' else 'kar'}_{k}.webp",quality=56,method=6)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        j=([] if len(sys.argv)>1 else [e.submit(fg,f) for f in glob.glob('cikti/F_*.png') if not SEC or any(k in f for k in SEC)])+[e.submit(pano,(z,k)) for z in('yaz','kis') for k in('acik_safak','acik_gun','acik_aksam','acik_alaca','acik_gece','kapali_gun')];[x.result() for x in j]
    o=Image.new('RGB',(1500,750*3))
    for i,z in enumerate(('yesil','kar')):
        for t,k in enumerate(('acik_gun','acik_aksam','acik_gece','kapali_gun','acik_safak','acik_alaca')):o.paste(Image.open(R+f'satranc/N_{z}_{k}.webp').resize((740,370)),(i*750,t*375))
    o.save('../mm.png');print('BITTI')
