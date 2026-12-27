# Draws two simulations, one in front of the other, into the app's sprite sheet.
# Usage: sheet.py FRONT.npy BACK.npy OUT.webp
import numpy as np,sys,os
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from colors import rgba
# The app reads the sheet with the same numbers: src/features/prs/flames.ts
COLS,ROWS,N,BACK=8,8,64,36         # after frame 63 comes frame 36
CW,CH,PAD=270,350,4
QUALITY,ALPHA_QUALITY=50,60        # WebP
front,back=np.load(sys.argv[1]).astype(np.float32),np.load(sys.argv[2]).astype(np.float32)
def loop(F):
    F=F[:N].copy();src=F.copy()
    for i in range(8):               # the last frames melt into the ones before the loop point
        k=(i+1)/9;j=N-8+i;F[j]=(1-k)*src[j]+k*src[BACK-8+i]
    return F
front,back=loop(front),loop(np.roll(back,190,2))
def over(a,b):  # premultiplied a over b
    return a+b*(1-a[...,3:])
def pre(c): c=c/255;return np.concatenate([c[...,:3]*c[...,3:],c[...,3:]],-1)
def frame(i):
    H=560;y=np.arange(H)[:,None]/H
    f,b=front[i],back[i]
    # brighter threads inside the flame, so it isn't flat
    det=(f-gaussian_filter(f,4,mode=('nearest','wrap')))[30:H+30];f=f[30:H+30];b=b[30:H+30];cool=.75*np.clip((y-.62)/.38,0,1)**1.6;f=np.clip(-cool+f*(.93-.13*y)+1.3*det,0,1)
    b=np.clip(-cool+b*.62*(1-.25*y),0,1)
    c=over(pre(rgba(gaussian_filter(f,.7,mode=('nearest','wrap')))),pre(rgba(gaussian_filter(b,1.3,mode=('nearest','wrap'))))*.9)
    c=c[::-1]
    # wrap sideways and repeat the bottom row, so neighbours in the sheet never bleed in
    im=np.stack([np.asarray(Image.fromarray(np.pad(c[...,k].astype(np.float32),((0,0),(16,16)),mode='wrap')).resize((CW+20,CH),Image.LANCZOS)) for k in range(4)],-1)[:,10-PAD:10+CW+PAD]
    im=np.pad(np.pad(im,((0,PAD),(0,0),(0,0)),mode='edge'),((PAD,0),(0,0),(0,0)))
    return np.clip(im,0,1)
w,h=CW+2*PAD,CH+2*PAD
sheet=np.zeros((ROWS*h,COLS*w,4),np.float32);lum=[]
for i in range(N):
    c=frame(i);r,q=divmod(i,COLS);sheet[r*h:r*h+h,q*w:q*w+w]=c
    lum.append(float((c[...,:3]@[.21,.72,.07]).mean()))
a=sheet[...,3:];rgb=np.where(a>.02,sheet[...,:3]/np.maximum(a,.02),np.array([.5,.15,.02]))
im=Image.fromarray((np.clip(np.concatenate([rgb,a],-1),0,1)*255).round().astype('uint8'))
im.save(sys.argv[3],quality=QUALITY,alpha_quality=ALPHA_QUALITY,method=6)
print(im.size,os.path.getsize(sys.argv[3])//1024,'KB',im.size[0]*im.size[1]*4/1e6,'MB decoded')
l=np.array(lum);print('brightness',np.round(l[::4],3),'biggest step per frame after the blast',np.abs(np.diff(l[12:])).max().round(4))
