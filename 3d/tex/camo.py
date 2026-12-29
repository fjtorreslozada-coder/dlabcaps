# small camo photo -> big seamless cloth. Keeps the photo: big pieces, turned and shifted, joined along the line where they match best
# usage: python3 camo.py <folder with 0.png..8.png, the photos of PTRF in order.html> <output folder>
import numpy as np,sys
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter
U=5; ROWS=4; EX=8   # enlargement; rows; blurred edge of the photo that is thrown away
def path(E):
    D=E.copy()
    for i in range(1,len(D)):
        p=np.pad(D[i-1],1,constant_values=1e12);D[i]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    j=int(D[-1].argmin());P=[j]
    for i in range(len(D)-2,-1,-1): a=max(0,j-1);j=a+int(D[i,a:j+2].argmin());P.append(j)
    return np.array(P[::-1]),D[-1].min()/len(D)
def join(a,b,o): # b to the right of a, sharing o columns
    x,y=a[:,-o:],b[:,:o];P,e=path(((x-y)**2).sum(2)+20);k=gaussian_filter((np.arange(o)[None]<P[:,None]).astype(float),1.1)[...,None];return np.concatenate([a[:,:-o],x*k+y*(1-k),b[:,o:]],1),e
def ring(a,o): # makes the right edge meet the left one
    x,y=a[:,-o:],a[:,:o];P,e=path(((x-y)**2).sum(2)+20);k=gaussian_filter((np.arange(o)[None]<P[:,None]).astype(float),1.1)[...,None];r=a[:,:-o].copy();r[:,:o]=x*k+y*(1-k);return r,e
T=lambda a:np.transpose(a,(1,0,2))
for n in range(9):
    R=np.random.default_rng(3+n);m=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB');m=m.crop((EX,EX,m.width-EX,m.height-EX));m=m.resize((m.width*U,m.height*U),Image.BICUBIC).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.UnsharpMask(6,130,2));A=np.asarray(m,float)
    # even out the big folds of light in the photo
    l=A.mean(2);g=gaussian_filter(l,130)/l.mean();A=np.clip(A/(g[...,None]**.6),0,255)
    F=[A,A[::-1,::-1]];ox=24*U;oy=15*U # as it is or turned half way: a flipped piece next to itself reads as a mirror
    def row(i,j): r,e=join(F[i],F[j],ox);r,f=ring(r,ox);return r,e+f
    rr=sorted((row(i,j)+((i,j),) for i,j in ((0,0),(0,1),(1,1))),key=lambda t:t[1])
    rr=[t for t in rr if t[2]==(0,1)]+[t for t in rr if t[2]!=(0,1)];rr=rr[:1];out=rr[0][0];last=[];W0=out.shape[1];rows=[(0,(0,1))]
    for q in range(1,ROWS): # each row takes the order and the shift that match best with the one above
        C=[]
        for r,e,k in rr[:8]:
            for s in range(0,r.shape[1],12):
                gap=lambda a,b:min((a-b)%W0,(b-a)%W0)
                if any(gap(s,v)<22*U for v,_ in rows): continue
                x=out[-oy::6,::6];y=np.roll(r,s,1)[:oy:6,::6];C.append((((x-y)**2).sum(2).min(0).mean()+.35*((x-y)**2).sum(2).mean()+e*.2,s,k,r))
        C.sort(key=lambda t:t[0]);_,s,k,r=C[0];rows.append((s,k));last.append(k);o,e=join(T(out),T(np.roll(r,s,1)),oy);out=T(o)
    o,e=ring(T(out),oy);out=T(o);h,w=out.shape[:2]
    Image.fromarray(np.clip(out,0,255).astype('uint8')).resize((1024,1024),Image.LANCZOS).save(f'{sys.argv[2]}/camo{n+1}.webp',quality=80,method=6);print(f"[{w/U/191*10.71:.2f}, {h/U/191*10.71:.2f}],",end=' ')
