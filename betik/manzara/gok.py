# gerçek gökyüzleri: 1935x2580 doğrusal .npy
import bpy,numpy as np,math,sys
from scipy.ndimage import map_coordinates,gaussian_filter
P=os.environ.get('MANZARA','manzara-kaynak/');Q='qwantani_'
# hdr, güneşin bakış yönünden sapması (derece), görüş
G={'acik_safak':(Q+'sunrise',38,62),'acik_gun':('kloofendal_43d_clear',150,62),'acik_aksam':(Q+'sunset',-34,62),'acik_alaca':(Q+'dusk_2',-20,62),'acik_gece':(Q+'night',120,50),
'az_safak':(Q+'dawn',50,62),'az_gun':('kloofendal_48d_partly_cloudy',135,62),'az_aksam':('belfast_sunset',-58,62),'az_alaca':('industrial_sunset',-55,62),'az_gece':(Q+'moonrise',90,55),'kapali_gun':('kloofendal_overcast',90,62)}
for k in sys.argv[1:]:
    n,off,hf=G[k];im=bpy.data.images.load(P+f'g8_{n}_puresky.hdr');W,H=im.size;px=np.empty(W*H*4,'f4');im.pixels.foreach_get(px);px=np.minimum(px.reshape(H,W,4)[::-1,:,:3],60)
    l=gaussian_filter(px[:H//2:4,::4].sum(-1),3);sj=l.max(0).argmax()*4/W*360
    w,h=1935,2580;t=math.tan(math.radians(hf/2));x,y=np.meshgrid(np.linspace(-t,t,w),np.linspace(t*h/w*1.06,-t*h/w*.94,h));p=math.radians(-9)
    y2=y*math.cos(p)+math.sin(p);z2=math.cos(p)-y*math.sin(p);lon=np.arctan2(x,z2)+math.radians(sj+off);lat=np.maximum(np.arctan2(y2,np.hypot(x,z2)),.004)
    c=[(.5-lat/np.pi)*H-.5,(lon/(2*np.pi)%1)*W];a=np.stack([map_coordinates(px[:H//2+4,:,q],c,order=1,mode='nearest') for q in range(3)],-1)
    np.save(P+'gok_'+k+'.npy',a.astype('f2'));print(k,a.reshape(-1,3).mean(0),a.max())
