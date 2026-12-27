import numpy as np
from scipy.ndimage import gaussian_filter
# heat -> color and opacity
K=np.array([0,.08,.18,.32,.50,.68,.86,1.0])
R=np.array([70,120,190,232,252,255,255,255]);G=np.array([6,16,40,78,122,172,216,240]);B=np.array([0,2,4,6,14,34,92,170])
A=np.array([0,.10,.42,.76,.90,.95,.97,1])
def rgba(T):
    T=np.clip(T,0,1)
    return np.stack([np.interp(T,K,c) for c in(R,G,B)]+[np.interp(T,K,A)*255],-1)
