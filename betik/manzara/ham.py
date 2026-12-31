import bpy,numpy as np,sys
from scipy.ndimage import map_coordinates
n,yon,hf,pitch,cik=sys.argv[1],*map(float,sys.argv[2:5]),sys.argv[5]
im=bpy.data.images.load(f'{n}.hdr');W,H=im.size;print(W,H)
px=np.empty(W*H*4,'f4');im.pixels.foreach_get(px);px=px.reshape(H,W,4)[::-1,:,:3]
np.save(f'{cik}_pano.npy',px.reshape(H//4,4,W//4,4,3).mean((1,3)).astype('f2'))
w,h=1290,2580;t=np.tan(np.radians(hf/2));x,y=np.meshgrid(np.linspace(-t,t,w),np.linspace(t*h/w,-t*h/w,h));p=np.radians(pitch);z=np.ones_like(x)
y2=y*np.cos(p)+z*np.sin(p);z2=z*np.cos(p)-y*np.sin(p);lon=np.arctan2(x,z2)+np.radians(yon);lat=np.arctan2(y2,np.hypot(x,z2))
r=(.5-lat/np.pi)*H-.5;c=(lon/(2*np.pi)%1)*W;r0,c0=int(r.min())-3,int(c.min())-3;S=px[r0:int(r.max())+4,c0:int(c.max())+4]
np.save(cik+'.npy',np.stack([map_coordinates(S[:,:,k],[r-r0,c-c0],order=1,mode='nearest') for k in range(3)],-1).astype('f4'))
