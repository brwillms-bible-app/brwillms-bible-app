
import json, math, re, statistics, subprocess, sys, hashlib
from pathlib import Path
import numpy as np
from scipy.signal import lfilter, resample_poly, bilinear, zpk2tf, butter, sosfilt

SR=44100; FRAME=1152
def decode(path):
    b=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-f","s16le","-ac","1","-ar",str(SR),"-"])
    return np.frombuffer(b,dtype="<i2").astype(np.float64)/32768.0

def _kcoef(fs):
    G=3.999843853973347; Q=0.7071752369554196; fc=1681.9744509555319
    K=math.tan(math.pi*fc/fs); Vh=10**(G/20); Vb=Vh**0.4996667741545416
    a0=1+K/Q+K*K
    b1=[(Vh+Vb*K/Q+K*K)/a0, 2*(K*K-Vh)/a0, (Vh-Vb*K/Q+K*K)/a0]; a1=[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]
    fc=38.13547087613982; Q=0.5003270373253953
    K=math.tan(math.pi*fc/fs); a0=1+K/Q+K*K
    return (b1,a1),([1,-2,1],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0])
_F1,_F2=_kcoef(SR)
def kweight(x): return lfilter(_F2[0],_F2[1],lfilter(_F1[0],_F1[1],x))
def _aw():
    f1,f2,f3,f4=20.598997,107.65265,737.86223,12194.217
    A1000=1.9997
    nums=[(2*math.pi*f4)**2*10**(A1000/20),0,0,0,0]
    dens=np.polymul(np.polymul([1,4*math.pi*f4,(2*math.pi*f4)**2],[1,4*math.pi*f1,(2*math.pi*f1)**2]),np.polymul([1,2*math.pi*f3],[1,2*math.pi*f2]))
    b,a=bilinear(nums,dens,SR); return b,a
_AB=_aw()
def aweight(x): return lfilter(_AB[0],_AB[1],x)

def ms_to_lufs(ms): return -0.691+10*np.log10(np.maximum(ms,1e-12))

def blocks(kx, bl, st):
    n=len(kx)
    if n<bl: return None
    c=np.concatenate(([0.0],np.cumsum(kx*kx)))
    starts=np.arange(0,n-bl+1,st)
    return (c[starts+bl]-c[starts])/bl

def gated(ms, rel=-10.0):
    if ms is None or len(ms)==0: return None
    l=ms_to_lufs(ms); m=ms[l>-70]
    if len(m)==0: return None
    r=ms_to_lufs(m.mean())+rel
    m2=ms[l>r]
    return float(ms_to_lufs(m2.mean())) if len(m2) else None

def line_loudness(kx):
    """speech-gated line loudness: BS.1770 gating (400 ms blocks) for lines >=0.8 s, 200 ms blocks for shorter lines"""
    n=len(kx)
    if n>=int(0.8*SR): v=gated(blocks(kx,int(0.4*SR),int(0.1*SR)))
    else: v=gated(blocks(kx,min(int(0.2*SR),n),int(0.05*SR)))
    if v is None:
        e=float(np.mean(kx*kx)) if n else 0
        v=float(ms_to_lufs(e)) if e>1e-12 else None
    return v

def tpeak(x):
    if len(x)==0: return -120.0
    y=resample_poly(x,4,1); return 20*math.log10(max(float(np.max(np.abs(y))),1e-9))

def momentary_spread(kx):
    ms=blocks(kx,int(0.4*SR),int(0.1*SR))
    if ms is None: return None,None,None
    l=ms_to_lufs(ms); act=l[l>-70]
    if len(act)==0: return None,None,None
    ref=ms_to_lufs(np.mean(ms[l>-70]))-10
    act=l[l>ref]
    if len(act)<4: return float(np.max(act)),0.0,float(np.mean(act))
    return float(np.max(act)), float(np.percentile(act,90)-np.percentile(act,10)), float(np.mean(act))

def st_max(kx):
    n=len(kx); bl=int(3*SR)
    if n<bl: return line_loudness(kx)
    ms=blocks(kx,bl,int(0.5*SR)); l=ms_to_lufs(ms); return float(np.max(l))

def centroid(x):
    if len(x)<2048: return None
    w=np.hanning(len(x)); s=np.abs(np.fft.rfft(x*w)); f=np.fft.rfftfreq(len(x),1/SR)
    return float((s*f).sum()/max(s.sum(),1e-12))

def snap_segments(x, frames, nseg):
    """Return (a,e,nxt): a=segment start, e=speech end (start of the silent gap), nxt=start of next segment, per segment. Snapped to silent gaps."""
    n=len(x); cum=np.concatenate(([0],np.cumsum(frames)))*FRAME
    K=len(frames)
    blk=int(0.01*SR); nb=n//blk
    rms=np.sqrt(np.mean(x[:nb*blk].reshape(nb,blk)**2,axis=1)); quiet=rms<2e-3
    runs=[]; i=0
    while i<nb:
        if quiet[i]:
            j=i
            while j<nb and quiet[j]: j+=1
            if j-i>=5: runs.append((i*blk,j*blk))
            i=j
        else: i+=1
    scale=n/cum[-1]
    used=set(); ends=[]; nexts=[]; fallback=0
    for k in range(1,K):
        nom=cum[k]*scale-0.125*SR
        best=None
        for ri,(a,e) in enumerate(runs):
            if ri in used: continue
            c=(a+e)/2; d=abs(c-(cum[k]*scale-(e-a)/2)) if False else abs(c-nom)
            # accept gap whose END is near the nominal start of next segment or whose centre is near nominal
            d=min(abs(c-nom), abs(e-cum[k]*scale))
            sc=d-0.3*(e-a)
            if d<SR*0.5 and (best is None or sc<best[0]): best=(sc,ri)
        if best is None:
            fallback+=1
            lo=max(int(nom)-SR//4,0)//blk; hi=min(int(nom)+SR//4,n-blk)//blk
            mi=lo+int(np.argmin(rms[lo:max(hi,lo+1)])) if hi>lo else int(nom)//blk
            a=max(mi*blk-SR//50,0); e=min(mi*blk+blk+SR//50,n)
        else:
            used.add(best[1]); a,e=runs[best[1]]
        ends.append(a); nexts.append(e)
    ends.append(n); nexts.append(n)
    starts=[0]+nexts[:-1]
    return starts,ends,nexts,fallback
