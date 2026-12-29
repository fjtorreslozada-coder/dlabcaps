# scan -> small seamless tile. R: light and dark of the cloth, G: white weft of denim, B: unused. Second file: relief
import numpy as np,sys
from PIL import Image
CM=26.7
S={'Corduroy':('ribbed_corduroy',26.65),'Denim':('denim_fabric_03',27.1),'Cotton':('terlenka',26.6),'Polyester':('bi_stretch',26.45),'Suede':('velour_velvet',27.8),'Waterproof':('stretch_poplin',28.6)}
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);enc=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055)
def cutline(g,ax,B,lo,hi): # the length at which the cloth best meets itself
    g=np.moveaxis(g,ax,0);a=g[:B]-g[:B].mean();best=(-9,0)
    for n in range(lo,hi):
        b=g[n:n+B];b=b-b.mean();c=(a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum());best=max(best,(c,n))
    return best
def seam(a,n,B,ax):
    a=np.moveaxis(a,ax,0);o=a[:n].copy();t=(np.arange(B)/(B-1)).reshape(-1,*([1]*(a.ndim-1)));t=t*t*(3-2*t);o[:B]=a[:B]*t+a[n:n+B]*(1-t);return np.moveaxis(o,0,ax)
out={}
for k,(f,cm) in S.items():
    I=lambda m,c:(lambda i:np.asarray(i.resize((2048,2048),Image.LANCZOS) if i.size!=(2048,2048) else i,float))(Image.open(f'{f}_{m}.jpg').convert(c))
    d=lin(I('diff','RGB')/255);ao=I('ao','L')/255;n=I('nor_gl','RGB')/127.5-1
    L=d@[.2126,.7152,.0722]
    weft=np.zeros_like(L)
    if k=='Denim':
        sat=(d.max(2)-d.min(2))/(d.max(2)+1e-6);weft=np.clip((np.median(sat)*.8-sat)/(np.median(sat)*.5),0,1)*np.clip((L-np.median(L))/(np.median(L)*2.2),0,1)
    L=L*(.55+.45*ao/ao.mean());y0=x0=300;P=1100
    st=np.dstack([L,weft,n])[y0:y0+1300,x0:x0+1300];key=st[...,0]/L.mean()+st[...,3]
    B=70;cy,ny=cutline(key,0,B,900,P);t=seam(st,ny,B,0);cx,nx=cutline(t[...,0]/L.mean()+t[...,3],1,B,900,P);t=seam(t,nx,B,1)
    Lm=t[...,0]/t[...,0][t[...,1]<.3].mean();N=1024
    if k in('Cotton','Polyester','Waterproof'):Lm=np.clip(1+(Lm-1)*2.2,.3,1.75)
    # keep a little of the slow unevenness of real cloth
    rs=lambda a:np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((N,N),Image.LANCZOS))
    g=np.clip(enc(np.clip(rs(Lm)/1.8,0,1)),0,1);w=np.clip(rs(t[...,1]),0,1);nn=np.dstack([rs(t[...,i]) for i in (2,3,4)]);nn[...,:2]-=nn[...,:2].mean((0,1));nn/=np.linalg.norm(nn,axis=2,keepdims=True)
    Image.fromarray((np.dstack([g,w,g*0])*255).round().astype('uint8')).save(f'{sys.argv[1]}/{k.lower()}.webp',quality=82,method=6);Image.fromarray(((nn+1)*127.5).round().astype('uint8')).save(f'{sys.argv[1]}/{k.lower()}_n.webp',quality=84,method=6)
    pc=cm/2048;out[k]=[round(nx*pc,2),round(ny*pc,2)];print(k,out[k],round(cx,2),round(cy,2),'weft',round(float(w.mean()),3))
