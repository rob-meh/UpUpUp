# 2D fire: incompressible flow, buoyancy, vorticity confinement, cooling gas. Saves heat per frame.
# Usage: simulate.py SEED OUT.npy
import numpy as np,sys
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.fft import rfft2,irfft2,fftfreq,rfftfreq
seed=int(sys.argv[1]);out=sys.argv[2]
rng=np.random.default_rng(seed)
NX,NY=432,640            # NY rows, row 0 at the bottom
FR,SUB=92,4
dt=1/SUB
yy,xx=np.mgrid[0:NY,0:NX].astype(np.float32)
kx=2*np.pi*rfftfreq(NX);ky=2*np.pi*fftfreq(2*NY)[:,None];k2=kx**2+ky**2;k2[0,0]=1
def adv(q,u,v,order=1):
    c=[yy-v*dt,xx-u*dt]
    return map_coordinates(q,c,order=order,mode='grid-wrap',prefilter=order>1)
def advect(q,u,v):  # MacCormack, clamped: keeps edges crisp
    c=[np.clip(yy-v*dt,0,NY-1),(xx-u*dt)%NX]
    f=map_coordinates(q,c,order=1,mode='grid-wrap')
    b=map_coordinates(f,[np.clip(yy+v*dt,0,NY-1),(xx+u*dt)%NX],order=1,mode='grid-wrap')
    r=f+.5*(q-b)
    y0=np.floor(c[0]).astype(int);x0=np.floor(c[1]).astype(int)%NX;y1=np.minimum(y0+1,NY-1);x1=(x0+1)%NX
    s=np.stack([q[y0,x0],q[y0,x1],q[y1,x0],q[y1,x1]])
    return np.clip(r,s.min(0),s.max(0))
def project(u,v):
    # mirrored in y so nothing flows through the floor
    U=np.concatenate([u,u[::-1]]);V=np.concatenate([v,-v[::-1]])
    fu,fv=rfft2(U,workers=2),rfft2(V,workers=2)
    d=(kx*fu+ky*fv)/k2
    return irfft2(fu-kx*d,s=U.shape,workers=2)[:NY],irfft2(fv-ky*d,s=V.shape,workers=2)[:NY]
def noise1(n,scale):  # periodic smooth 1-D noise in x evolving
    return gaussian_filter(rng.standard_normal(n),scale,mode='wrap')*np.sqrt(scale)*1.9
x=np.arange(NX)/NX
sides=.42+.58*np.abs(np.cos(np.pi*(x)))**1.4      # hotter at the screen's sides
u=np.zeros((NY,NX));v=np.zeros((NY,NX));T=np.zeros((NY,NX))
A=noise1(NX,16);B=noise1(NX,6)
C=noise1(NX,30);D=noise1(NX,9);WIND=27
# tongues: narrow columns that shoot ahead of the rest in the blast
P=np.clip(noise1(NX,7)+.35*noise1(NX,18),-1.2,2)
frames=[]
SRC=26
for f in range(FR):
    t=f/30
    blast=np.exp(-t/.16)               # the first quarter second is violent
    for s in range(SUB):
        A=.88*A+.475*noise1(NX,16);B=.76*B+.65*noise1(NX,6)
        burn=np.clip(.42+.56*A+.40*B+(.75+.5*P)*blast,0,1)
        band=np.exp(-(yy/SRC)**4)
        src=band*burn
        T=np.maximum(T,src*1.0)
        v+=dt*band*(burn-.35)*(1.5*sides+5.5*blast)
        # buoyancy, with a little drag
        v+=dt*(1.05+1.6*blast)*np.where(T>.05,T,0)*(.45+.75*sides)
        v*=1-.035*dt;u*=1-.035*dt
        # turbulence: small random kicks inside the hot gas
        kick=gaussian_filter(rng.standard_normal((NY//4,NX//4)),2.2,mode='wrap')*7
        kick=np.kron(kick,np.ones((4,4)));u+=dt*(6+5*blast)*kick*np.clip(T*2,0,1)
        # vorticity confinement
        w=(np.roll(v,-1,1)-np.roll(v,1,1)-np.roll(u,-1,0)+np.roll(u,1,0))/2
        m=gaussian_filter(np.abs(w),1.2,mode='wrap');gx=(np.roll(m,-1,1)-np.roll(m,1,1))/2;gy=(np.roll(m,-1,0)-np.roll(m,1,0))/2
        g=np.sqrt(gx*gx+gy*gy)+1e-5
        u+=dt*.8*gy/g*w;v-=dt*.8*gx/g*w
        v[-60:]*=.9;v[0]=np.maximum(v[0],0)
        u,v=project(u,v)
        sp=np.sqrt(u*u+v*v);lim=np.minimum(1,34/np.maximum(sp,1e-6));u*=lim;v*=lim
        # the updraft: each column is pushed up at its own speed, which wanders
        C=.985*C+.17*noise1(NX,30)
        D=.9*D+.435*noise1(NX,9)
        W=(WIND*(.45+.75*sides)*(1+.22*C+.22*D)+44*blast*(.4+.5*sides)*(1+.42*P))[None,:]*np.clip(yy/60+.35,0,1)
        u,v,T=adv(u,u,v+W),adv(v,u,v+W),advect(T,u,v+W)
        # cooling: thin wisps lose heat faster than thick flame
        thin=np.clip(1-gaussian_filter(T,5,mode='wrap')*1.5,0,1)
        T=np.maximum(T-dt*(.030+.11*thin+.045*T**3)*(1.25-.35*sides),0)
        T[-40:]*=.9
    frames.append(T.astype(np.float16).copy())
    if f%15==0:print(f,round(float(np.abs(v).max()),1),flush=True)
np.save(out,np.array(frames))
