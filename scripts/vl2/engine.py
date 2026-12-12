
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from scipy.ndimage import minimum_filter1d, uniform_filter1d

T_FILE=-23.0; FILE_TOL=0.25
CEIL_DB=-1.5            # limiter ceiling before AAC; final encoded true peak must be <= -1.0
MAX_G=16.0; PEAK_HEAD=2.5   # per-line boost allowed to exceed the ceiling by this much (limiter takes the rest)
RIDE_STRENGTH=0.8; RIDE_UP=4.0; RIDE_DN=5.0; RIDE_DZ=1.5

def seg_measure(kxs, axs):
    """returns (LK, LA, mask info) speech-gated: BS.1770 gating on the K-weighted blocks; A-weighted power over the same blocks"""
    n=len(kxs)
    if n<int(0.05*SR): return None,None
    if n>=int(0.8*SR): bl,stp=int(0.4*SR),int(0.1*SR)
    else: bl,stp=min(int(0.2*SR),n),int(0.05*SR)
    mk=blocks(kxs,bl,stp); ma=blocks(axs,bl,stp)
    l=ms_to_lufs(mk); ok=l>-70
    if not ok.any():
        e=float(np.mean(kxs*kxs)); return (ms_to_lufs(e) if e>1e-12 else None),None
    rel=ms_to_lufs(mk[ok].mean())-10
    mask=l>rel
    if not mask.any(): mask=ok
    return float(ms_to_lufs(mk[mask].mean())), float(ms_to_lufs(ma[mask].mean()))

def ride_curve(kxs, lint):
    """within-line slow gain riding (dB per sample) flattening phrase-level swings; None for short lines"""
    n=len(kxs)
    if n<int(1.2*SR): return None
    bl=int(0.4*SR); hop=int(0.05*SR)
    ms=blocks(kxs,bl,hop)
    if ms is None or len(ms)<6: return None
    L=ms_to_lufs(ms); centers=np.arange(len(ms))*hop+bl//2
    active=L>(lint-8.0)
    if active.sum()<4: return None
    target=float(np.median(L[active]))
    dev=target-L
    d=np.clip(RIDE_STRENGTH*np.sign(dev)*np.maximum(np.abs(dev)-RIDE_DZ,0.0),-RIDE_DN,RIDE_UP)
    d=np.where(active,d,np.nan)
    idx=np.arange(len(d)); good=~np.isnan(d)
    d=np.interp(idx,idx[good],d[good])            # interpolate through pauses, hold at the edges
    d=np.where(active,d,np.minimum(d,0.0))        # never boost inside a pause
    d=uniform_filter1d(d,size=5,mode="nearest")
    return np.interp(np.arange(n),centers,d)

def true_limit(y, ceil_db):
    ceil=10**(ceil_db/20)
    os_=resample_poly(y,4,1); pk=np.abs(os_)[:len(y)*4].reshape(-1,4).max(1) if len(os_)>=len(y)*4 else np.abs(y)
    if len(pk)<len(y): pk=np.pad(pk,(0,len(y)-len(pk)))
    need=np.minimum(1.0,ceil/np.maximum(pk,1e-9))
    if need.min()>=0.9999: return y,0.0
    W=int(0.010*SR)|1
    g=uniform_filter1d(minimum_filter1d(need,size=W),size=W)
    g=np.minimum(g,1.0)
    return y*g, float(-20*np.log10(g.min()))

def level_file(x, st, en, nx, speakers, texts=None, T=T_FILE, ride=True):
    """x float PCM; st/en/nx per-segment start/speech-end/next-start. Returns y (pre-limiter, at line target T), rows."""
    kx=kweight(x); ax=aweight(x); n=len(x); K=len(st)
    # offset between the two meters: use narrator lines so the narrator is the anchor for both
    pre=[]
    for k in range(K):
        a,e=st[k],max(en[k],st[k]+1)
        pre.append(seg_measure(kx[a:e],ax[a:e]))
    nar=[(m[0]-m[1]) for m,sp,a,e in zip(pre,speakers,st,en) if sp=="narrator" and m[0] is not None and m[1] is not None and (e-a)>=int(1.0*SR)]
    allv=[(m[0]-m[1]) for m in pre if m[0] is not None and m[1] is not None]
    c=statistics.median(nar) if nar else (statistics.median(allv) if allv else 0.0)
    rows=[]; gains=[]; rides=[]
    for k in range(K):
        a,e=st[k],max(en[k],st[k]+1)
        LK,LA=pre[k]
        Lp=None if LK is None else (LK if LA is None else 0.5*LK+0.5*(LA+c))
        r=None
        if ride and LK is not None:
            r=ride_curve(kx[a:e],LK)
        if r is not None:
            kk=kx[a:e]*(10**(r/20)); aa=ax[a:e]*(10**(r/20))
            LK2,LA2=seg_measure(kk,aa)
            Lp2=LK2 if LA2 is None else 0.5*LK2+0.5*(LA2+c)
        else:
            Lp2=Lp
        dur=(e-a)/SR
        if Lp2 is None: G=0.0
        else:
            w=min(1.0,max(0.0,(dur-0.25)/0.55))
            G=w*(T-Lp2)
            G=max(-MAX_G,min(MAX_G,G))
            if G>0:
                seg=x[a:e]*(10**(r/20)) if r is not None else x[a:e]
                pk=tpeak(seg)
                G=max(0.0,min(G,CEIL_DB+PEAK_HEAD-pk)) if pk>-90 else G
        gains.append(G); rides.append(r)
        rows.append(dict(i=k,sp=speakers[k],dur=round(dur,2),LK=None if LK is None else round(LK,2),LA=None if LA is None else round(LA,2),Lp_before=None if Lp is None else round(Lp,2),Lp_after_ride=None if Lp2 is None else round(Lp2,2),gain_db=round(G,2),ride=None if r is None else [round(float(r.min()),1),round(float(r.max()),1)]))
    # build the gain curve: per-line static gain + riding, ramped in the silent gaps
    gdb=np.zeros(n); prev=0
    for k in range(K):
        a,e=st[k],max(en[k],st[k]+1)
        base=gains[k]
        gdb[a:e]=base
        if rides[k] is not None: gdb[a:e]+=rides[k]
        if k<K-1:
            gs,ge=en[k],nx[k]
            gdb[gs:ge]=0  # placeholder, filled by ramp below
    # fill gaps: linear ramp (50 ms) centred in the gap between the end gain of line k and the start gain of line k+1
    for k in range(K-1):
        gs,ge=en[k],nx[k]
        if ge<=gs: continue
        g0=gdb[max(gs-1,0)]; g1=gdb[min(ge,n-1)]
        L=ge-gs; rl=int(min(0.05*SR,0.6*L)); rs=(gs+ge)//2-rl//2
        gdb[gs:rs]=g0
        if rl>0: gdb[rs:rs+rl]=np.linspace(g0,g1,rl)
        gdb[rs+rl:ge]=g1
    y=x*(10**(gdb/20))
    return y,rows,c

def integrated(y):
    return gated(blocks(kweight(y),int(0.4*SR),int(0.1*SR)))

def encode_aac(y, out):
    a=np.clip(np.rint(y*32768.0),-32768,32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg","-v","error","-y","-f","s16le","-ac","1","-ar",str(SR),"-i","-","-c:a","aac","-b:a","64k","-ac","1","-ar",str(SR),"-movflags","+faststart",str(out)],input=a,check=True)

def ff_measure(path):
    o=subprocess.run(["ffmpeg","-nostats","-i",str(path),"-af","ebur128=peak=true","-f","null","-"],capture_output=True,text=True).stderr
    i=re.findall(r"I:\s+(-?[\d.]+) LUFS",o); tp=re.findall(r"Peak:\s+(-?[\d.]+) dBFS",o); lra=re.findall(r"LRA:\s+([\d.]+) LU",o)
    return float(i[-1]), float(tp[-1]), float(lra[-1])

def finalize(y, out, T=T_FILE):
    """file-level: gain to T, gentle true-peak limiter, AAC; iterate until encoded loudness within tolerance and true peak <= -1.0"""
    I0=integrated(y); G=T-I0; ceil=CEIL_DB; info={}
    for it in range(6):
        z,gr=true_limit(y*(10**(G/20)),ceil)
        encode_aac(z,out)
        I,TP,LRA=ff_measure(out)
        info=dict(I=I,TP=TP,LRA=LRA,limiter_max_gr_db=round(gr,2),file_gain_db=round(G,2),ceiling=ceil,pre_gain_I=I0)
        if TP>-1.0:
            ceil-= (TP+1.0)+0.15; continue
        if abs(I-T)>FILE_TOL:
            G+= (T-I); continue
        break
    return info
