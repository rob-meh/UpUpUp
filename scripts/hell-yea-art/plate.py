# Draws one repeating tile of diamond plate steel at the three iPhone scales.
# Usage: plate.py OUT_DIR
import numpy as np,sys,os
from PIL import Image
N,K=216,3   # 72 pt at 3x, supersampled
n=N*K; y,x=np.mgrid[0:n,0:n]/n   # 0..1 of a tile
h=np.zeros((n,n))
L,Wd=.265,.074  # half length and half width of a raised bar
for cx,cy,s in((.25,.25,1),(.75,.25,-1),(.25,.75,-1),(.75,.75,1)):
    dx=(x-cx+.5)%1-.5; dy=(y-cy+.5)%1-.5
    a=(dx+s*dy)/2**.5; b=(dx-s*dy)/2**.5
    w=Wd*np.clip(1-(np.abs(a)/L)**2.4,0,1)**.8   # lens with blunt ends
    d=np.where(w>0,np.clip(1-np.abs(b)/np.maximum(w,1e-6),0,1),0)*np.clip(w/Wd,0,1)
    h=np.maximum(h,np.clip(d*1.9,0,1)**.75)
def blur(a,r):
    f=np.fft.fftfreq(n)*n; g=np.exp(-2*(np.pi*r/n)**2*(f[:,None]**2+f[None]**2))
    return np.fft.ifft2(np.fft.fft2(a)*g).real
hh=blur(h,2.5)
gy=(np.roll(hh,-1,0)-np.roll(hh,1,0))/2; gx=(np.roll(hh,-1,1)-np.roll(hh,1,1))/2
light=-(gx*.5+gy*.85)*-1        # lit from the top left
light=(gx*.45+gy*.9)*11
sh=np.roll(blur(h,7),(9,6),(0,1))*(1-hh)   # soft shadow under each bar
v=.96+.42*hh+.95*np.clip(light,-.7,1)-.5*sh
rng=np.random.default_rng(4)
grain=blur(rng.standard_normal((n,n)),1); f=np.fft.fft2(grain); fy=np.abs(np.fft.fftfreq(n)*n); f*=np.exp(-(np.abs(np.fft.fftfreq(n)*n)/9)**2)[None,:]; g=np.fft.ifft2(f).real; v+=.032*g/g.std()  # brushed, sideways
rgb=np.clip(v[...,None]*np.array([0x40,0x44,0x48]),0,255)
rgb=rgb.reshape(N,K,N,K,3).mean((1,3))
def colors64(image): return image.quantize(64,dither=0)
big=colors64(Image.fromarray(rgb.round().astype('uint8')))
big.save(os.path.join(sys.argv[1],'diamondPlate@3x.png'),optimize=True)
# the smaller tiles are shrunk from the finished big one
for name,size in(('diamondPlate.png',72),('diamondPlate@2x.png',144)):
    small=big.convert('RGB').resize((size,size),Image.LANCZOS)
    colors64(small).save(os.path.join(sys.argv[1],name),optimize=True)
