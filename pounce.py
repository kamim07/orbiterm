"""Build effects/error.png: the space cat pounces on a bug. Needs NumPy and Pillow at build time.

Simple 3D shapes are shaded per pixel, then reduced to one color per dot.
Overlay.cs enlarges each dot to fit the terminal window.
"""
from math import sin,cos,pi,exp
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image

W,H,SS=250,140,2
FPS=100/3; T=2.85; N=95; HIT=1.30 # seconds; Overlay.cs plays 95 frames in 2850 ms
yy,xx=np.mgrid[0:H*SS,0:W*SS]; X=(xx+.5)/SS; Y=H-(yy+.5)/SS
G=14 # ground height
def C(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])**1.8
ORG,CRM,SUIT,SUITD,PINK=C('f9a868'),C('ffe6af'),C('1a93ad'),C('14506a'),C('e08a92')
DARK,TEAL,MAG,HOT=C('0a0d16'),C('60dcdf'),C('b0304f'),C('ffd9a0')
def nrm(v): v=np.array(v,float); return v/np.linalg.norm(v)
KEY,RIM=nrm((-.45,.7,.6)),nrm((.75,.45,-.1))
class R:
    def __init__(s): 
        s.z=np.full(X.shape,-1e9); s.n=np.zeros(X.shape+(3,)); s.c=np.zeros(X.shape+(3,)); s.e=np.zeros(X.shape); s.g=np.zeros(X.shape)
    def cap(s,a,b,ra,rb,col,gloss=.15,emit=0,col2=None):
        a=np.array(a,float);b=np.array(b,float); m=max(ra,rb)+1
        x0=max(0,int((min(a[0],b[0])-m)*SS)); x1=min(W*SS,int((max(a[0],b[0])+m)*SS)+1)
        y0=max(0,int((H-max(a[1],b[1])-m)*SS)); y1=min(H*SS,int((H-min(a[1],b[1])+m)*SS)+1)
        if x0>=x1 or y0>=y1: return
        q=np.s_[y0:y1,x0:x1]; px,py=X[q],Y[q]; dx,dy=b[0]-a[0],b[1]-a[1]; L=dx*dx+dy*dy
        t=np.clip(((px-a[0])*dx+(py-a[1])*dy)/L,0,1) if L>1e-6 else np.zeros(px.shape)
        r=ra+(rb-ra)*t; ex,ey=px-a[0]-t*dx,py-a[1]-t*dy; k=r*r-ex*ex-ey*ey
        hz=np.sqrt(np.maximum(k,0)); z=a[2]+(b[2]-a[2])*t+hz; ok=(k>0)&(z>s.z[q])
        n=np.stack([ex/r,ey/r,hz/r],-1)
        s.z[q]=np.where(ok,z,s.z[q]); s.n[q]=np.where(ok[...,None],n,s.n[q])
        c=col if col2 is None else col+(col2-col)*np.clip(t[...,None]*2-1,0,1)
        s.c[q]=np.where(ok[...,None],c,s.c[q]); s.e[q]=np.where(ok,emit,s.e[q]); s.g[q]=np.where(ok,gloss,s.g[q])
    def ball(s,p,r,col,gloss=.15,emit=0): s.cap(p,p,r,r,col,gloss,emit)
    def shade(s,light=0,lp=(0,0,0)):
        hit=s.z>-1e8; n=s.n
        d=np.maximum(0,(n@KEY)*.75+.25); hv=nrm(KEY+np.array([0,0,1])); sp=np.maximum(0,n@hv)**28
        rim=np.maximum(0,n@RIM)*(1-n[...,2])**1.4
        o=s.c*(d[...,None]*1.02+C('24406a')*.55)+s.g[...,None]*sp[...,None]*np.array([1,.98,.92])+rim[...,None]*C('9a86ff')*1.0
        if light>0:
            v=np.stack([lp[0]-X,lp[1]-Y,lp[2]-s.z],-1); D=np.linalg.norm(v,axis=-1)
            l=np.maximum(0,(n*v).sum(-1)/D*.8+.2)/(1+(D/26)**2)
            o+=l[...,None]*light*(s.c*.7+.12)*HOT*3
        o=o*(1-s.e[...,None])+s.c*s.e[...,None]*1.6
        return np.where(hit[...,None],o,0),hit.astype(float)
# poses: pelvis chest head near-front far-front near-back far-back (root-relative, y up)
P=dict(stand=[(18,23),(-10,25),(-23,47),(-14,3),(-5,3),(17,3),(26,3)],
 alert=[(18,23),(-10,27),(-25,52),(-14,3),(-5,3),(17,3),(26,3)],
 crouch=[(17,24),(-4,14),(-18,30),(-20,3),(-10,3),(10,3),(22,3)],
 push=[(14,25),(-14,27),(-30,43),(-32,16),(-26,22),(23,3),(31,3)],
 leap=[(23,20),(-13,25),(-31,38),(-45,24),(-40,31),(46,10),(49,18)],
 strike=[(20,33),(-9,27),(-20,43),(-41,6),(-30,13),(31,17),(37,25)],
 land=[(17,17),(-9,16),(-20,33),(-23,3),(-11,3),(12,3),(25,3)],
 sit=[(12,15),(0,30),(-5,55),(-10,3),(1,3),(4,4),(22,4)])
# time, pose, root x, root y, yaw(-1 left, 0 viewer), pitch, squint
K=[(0,'stand',170,0,-.25,0,0),(.38,'stand',170,0,-.3,0,0),(.52,'alert',171,0,-.75,.02,0),(.66,'alert',171,0,-.8,0,0),
 (.90,'crouch',179,0,-.8,-.05,.45),(1.06,'crouch',182,-1,-.8,-.05,.5),(1.12,'push',156,4,-.8,.1,.2),(1.20,'leap',131,27,-.8,-.05,0),
 (HIT,'strike',106,10,-.8,-.25,.3),(HIT+.07,'strike',105,9,-.8,-.25,.3),(HIT+.18,'land',104,0,-.7,-.1,.9),(HIT+.32,'land',104,0,-.6,-.05,.9),
 (HIT+.62,'sit',108,0,-.15,.05,0),(9,'sit',108,0,0,.0,0)]
def ease(u): return u*u*(3-2*u)
def pose(t):
    for a,b in zip(K,K[1:]):
        if t<=b[0]:
            u=max(0,(t-a[0])/(b[0]-a[0]))
            fast=a[1] in('push','leap'); u=u if fast else (u*u if a[1]=='crouch' and b[1]=='push' else ease(u))
            if a[1]=='sit': u=ease(min(1,(t-a[0])/.3))
            q=[np.array(m)*(1-u)+np.array(n)*u for m,n in zip(P[a[1]],P[b[1]])]
            v=[p*(1-u)+r*u for p,r in zip(a[2:],b[2:])]
            return [p+np.array([v[0],G+v[1]]) for p in q],v
def z3(p,z): return (p[0],p[1],z)
def limb(r,a,b,z,bend,w=5.2,col=SUIT):
    a,b=np.array(a),np.array(b); d=b-a; L=np.hypot(*d)+1e-6
    m=(a+b)/2+np.array([-d[1],d[0]])/L*bend*max(0,1-L/44)
    r.cap(z3(a,z),z3(m,z),w+1.6,w,col); r.cap(z3(m,z),z3(b,z),w,w-.4,col)
    e=b-(b-m)/(np.hypot(*(b-m))+1e-6)*3.5; r.cap(z3(e,z),z3(e,z),w+.6,w+.6,TEAL*.8,.3)
    r.cap(z3(b,z+1),z3(b+np.array([-3,0]),z+1),w+.5,w-.2,ORG,.08)
def cat(r,t):
    (pe,ch,hd,fn,ff,bn,bf),v=pose(t); yaw,pitch,sq=v[2:]
    if .92<t<1.08: pe=pe+np.array([2.2*sin((t-.92)*75),0])
    br=.5*sin(t*5); ch=ch+np.array([0,br])
    # tail follows the pelvis with delay
    pts=[]
    for k in range(13):
        q,_=pose(max(0,t-.012*k)); b=q[0]; u=k/12
        a=.25+1.5*u+.45*sin(t*6-k*.35)*u
        if HIT-.25<t<HIT+.12: a=.1+.5*u
        base=pts[-1] if pts else b+np.array([10,3])
        pts.append(base+np.array([cos(a),sin(a)])*3.6+(b-pe)*.10)
    for k in range(12): r.cap(z3(pts[k],-7),z3(pts[k+1],-7),4.3-.05*k,4.3-.05*(k+1),ORG if k<9 else CRM,.05)
    sh=ch+np.array([-1,-5]); hp=pe+np.array([2,-4])
    limb(r,sh+[6,0],ff,-11,3,col=SUITD); limb(r,hp+[5,0],bf,-11,-9,5.6,SUITD)
    r.cap(z3(pe,0),z3(ch,1),14,13,SUIT,.25)
    r.ball(z3(pe+[1,-1],2),13.6,SUIT,.25)
    mid=(pe+ch)/2; r.cap(z3(mid+[3,10],1),z3(mid+[-6,10],1),6.5,6.5,SUITD,.4)  # life pack
    r.cap(z3(mid+[3,13],4),z3(mid+[-4,13],4),1.4,1.4,HOT,.2,.8)
    limb(r,sh+[-2,0],fn,9,3); limb(r,hp,bn,9,-9,5.8)
    # head: features sit on a rotated sphere
    hr=17.5; hz=8; h=np.array([hd[0],hd[1],hz])
    def on(a,p,rad=hr):
        a+=yaw; p+=pitch
        return (h[0]+rad*sin(a)*cos(p),h[1]+rad*sin(p),h[2]+rad*cos(a)*cos(p))
    ne=ch+(hd-ch)*.35; r.cap(z3(ne,3),z3(ne+[-1,1],3),11,12,TEAL*.75,.5)
    r.cap((h[0]-1.5*cos(yaw),h[1]-1,hz),(h[0]+1.5*cos(yaw),h[1]-1,hz),hr,hr,ORG,.06)
    for s in(-1,1):
        r.cap(on(s*.62,.60,14),on(s*.74,.80,30),8.2,1.0,ORG*(1 if s*yaw>=0 or abs(yaw)<.5 else .85),.05)
        r.cap(on(s*.56,.66,20.5),on(s*.70,.80,28.5),4.4,.7,PINK*1.1,.05)
        r.cap(on(s*.2,-.32,14),on(s*.25,-.32,14),6.4,6.2,CRM,.05)
    r.ball(on(0,-.52,13),6,CRM,.05)
    r.cap(on(-.05,-.13,20.6),on(.05,-.13,20.6),1.7,1.7,PINK*.8,.3)
    for s in(-1,1): r.cap(on(s*.02,-.30,20.6),on(s*.10,-.36,20.4),.7,.7,DARK,0); r.cap(on(s*.10,-.36,20.4),on(s*.21,-.27,20),.7,.6,DARK,0)
    for k in(-1,0,1): r.cap(on(k*.24,.86,15.6),on(k*.24,.62,17),2,1,ORG*.55,.05)  # forehead stripes
    bl=max(sq,1 if 2.28<t<2.38 else 0)
    for s in(-1,1):
        o=3.3*(1-bl)
        if bl>=.7:
            for k in range(4): r.cap(on(s*.46+(k-2)*.10,.10+.07*(1-((k-2)/2)**2),18.2),on(s*.46+(k-1)*.10,.10+.07*(1-((k-1)/2)**2),18.2),.9,.9,DARK,0)
        else: r.cap(on(s*.46,.12-o/40,15.6),on(s*.46,.12+o/40,15.6),4.5-2.7*bl,4.5-2.7*bl,DARK,.2)
        if bl<.7:
            p=on(s*.46,.2,19); r.ball((p[0]-1.1,p[1]+.9,p[2]+2),1.7,np.ones(3),0,1)
    return h,25.5
def bug(r,t,bx):
    g=G; w=t*34; bob=abs(sin(w))*.8; c=(bx-2,g+11+bob)
    for s_,z in((-1,-6),(1,8)):
        for k in(-1,0,1):
            ph=sin(w+k*2.1+s_*1.5); f=(bx+k*10+ph*3.2+k*2,g+max(0,cos(w+k*2.1+s_*1.5))*2.5); kn=(bx+k*10.5,g+10)
            col=C('ff6f7d')*(.75 if s_>0 else .35)
            r.cap((bx+k*5,g+8,z*.6),(*kn,z),1.4,1.3,col); r.cap((*kn,z),(*f,z),1.3,.9,col)
    for k,(rx,ra) in enumerate(((-9,6.5),(-3.5,9),(3,9.4))): r.ball((c[0]+rx,c[1]+.6*k,k*1.2),ra,MAG*(.75+.2*k),.9)
    for sx,sy in((-5,5),(1,3),(3.5,8)): r.ball((c[0]+sx,c[1]+sy-2,8.2),1.7,MAG*.12,.4)
    hd=(c[0]+13,c[1]-.5); r.ball((*hd,3),7,C('5a2246'),.8)
    for s_ in(-1,1):
        m=(hd[0]+4+s_*1.5,hd[1]+10,3+s_*2); e=(hd[0]+10+s_*2.5,hd[1]+13+sin(w*.5+s_),3+s_*2)
        r.cap((hd[0]+2,hd[1]+5,3+s_*2),m,.9,.8,C('ff6f7d')*.8); r.cap(m,e,.8,.7,C('ff6f7d')*.8); r.ball(e,1.5,C('ffb060'),0,.8)
    r.ball((hd[0]+2.6,hd[1]+1,9),2.7,C('ffc070'),0,1); r.ball((hd[0]+3.4,hd[1]+1,11.5),1.2,DARK,0,0)
def glass(img,al,h,rad,light):
    dx,dy=(X-h[0])/rad,(Y-h[1])/rad; d2=dx*dx+dy*dy; m=d2<1; nz=np.sqrt(np.maximum(0,1-d2))
    f=(1-nz)**3*np.clip(.75+.35*(-dx+dy),.35,1.2)
    a1=np.exp(-((np.sqrt(d2)-.80)/.055)**2)*np.clip(((-dx*.75+dy*.66)/np.sqrt(d2+1e-6)-.80)*7,0,1)
    a2=np.exp(-((np.sqrt(d2)-.86)/.04)**2)*np.clip(((dx*.8-dy*.6)/np.sqrt(d2+1e-6)-.86)*6,0,1)*.45
    e=f[...,None]*TEAL*1.25+(a1*.5+a2)[...,None]*np.array([.9,1,1])+light*f[...,None]*HOT*1.2
    base=C('0d2a42')*.55
    img=np.where(m[...,None],img*.97+(1-al[...,None])*base+e,img)
    return img,np.where(m,1,al)
rng=np.random.default_rng(7); M=420
ang=rng.uniform(0,2*pi,M); rr=np.sqrt(rng.uniform(0,1,M))
p0=np.stack([rr*cos(0)*np.cos(ang)*13,rr*np.sin(ang)*8],-1)
dirn=np.stack([-1.0+.9*rng.normal(size=M),.75+.6*rng.normal(size=M)],-1)
spd=rng.gamma(2.2,38,M)[:,None]; life=rng.uniform(.35,1.05,M); hot=rng.uniform(0,1,M)
BX=62
def fx(img,al,t):
    u=t-HIT
    if u<0: return img,al
    o=np.zeros(img.shape); cx,cy=BX+6,G+11
    # flash core and a soft glow
    D=np.hypot(X-cx,(Y-cy)); 
    if u<.35:
        k=exp(-u*17); o+=(np.exp(-(D/(9+u*70))**2)*k*2.2)[...,None]*np.array([1,.93,.78])+(np.exp(-D/22)*k*.8)[...,None]*C('ff9a50')
    o*=np.clip((Y-G+9)/9,0,1)[...,None]
    dr=4.2; q=np.array([cx,cy])+p0+dirn*spd*(1-exp(-dr*u))/dr*1.7; q[:,1]-=60*u*u
    b=q[:,1]<G-1; q[b,1]=G-1+(G-1-q[b,1])*.25
    f=np.clip(1-u/life,0,1)
    heat=max(0,1-u*3.2)
    for (x,y),w,hh in zip(q,f,hot):
        if w<=0: continue
        i,j=int((H-y)*SS),int(x*SS); s=1+(hh>.72)
        if 0<=i<H*SS-3 and 0<=j<W*SS-3:
            c=HOT*heat+(MAG*1.5 if hh<.55 else C('ff9a58') if hh<.88 else TEAL)*(1-heat)
            o[i:i+s+1,j:j+s+1]+=c*w**.7*1.5
    return img+o,np.maximum(al,np.clip(o.max(-1)*3,0,1))
def sub(t):
    light=0 if t<HIT else exp(-(t-HIT)*9)*1.6
    r=R(); bx=-22+(BX+22)*min(1,t/.62)**.85 if t<.62 else BX-(1.5*sin((t-.62)*60) if t>.9 else 0)
    if t<HIT: bug(r,t if t<.62 else .62+(t-.62)*.15,bx)
    h,rad=cat(r,t)
    img,al=r.shade(light,(BX+8,G+12,14)); img,al=glass(img,al,h,rad,light)
    return fx(img,al,t)
bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
noise=rng.uniform(0,1,(H,W))
def dots(i):
    t=i/FPS; fast=1.06<t<HIT or HIT+.0<t<HIT+.5; n=14 if fast else 3
    if HIT<=t<HIT+.07: n=2
    acc=0
    for k in range(n): acc=acc+sub(max(0,t+(k/n-.5)*(.55/FPS) if not(HIT-.03<t<HIT) else t-k*.004))[0]
    a=acc/n; a=a.reshape(H,SS,W,SS,3).mean((1,3))
    a=a*1.18/(1+.16*a); a=np.clip(a,0,1)**(1/1.9)
    vis=min(1,t/.16) if t<.16 else min(1,(T-t)/.28)
    a[noise>vis]=0
    e=np.minimum(np.arange(W),W-1-np.arange(W))/16; a[noise>e[None,:]]=0
    a[a.max(-1)<.10+.20*noise*(1 if t>=HIT else 0)*(a.max(-1)<.33)]=0
    return (np.clip(a+(bay[np.arange(H)[:,None]%4,np.arange(W)%4,None]-.5)/28*(a.max(-1,keepdims=True)>0),0,1)*255).astype(np.uint8)

if __name__=='__main__':
    with Pool() as pool: strip=np.concatenate(pool.map(dots,range(N)))
    lit=strip.max(-1)>0
    sample=strip[lit][::7]; sample=sample[:len(sample)//500*500].reshape(-1,500,3)
    small=Image.fromarray(sample).quantize(255,method=Image.Quantize.MEDIANCUT)
    index=np.array(Image.fromarray(strip).quantize(palette=small,dither=Image.Dither.NONE))
    # Index zero is transparent, as in effects.py.
    out=Image.fromarray(np.where(lit,index+1,0).astype(np.uint8),'P')
    out.putpalette(bytes(3)+bytes(small.getpalette()[:765]))
    out.save(Path(__file__).parent/'effects'/'error.png',optimize=True,transparency=0)
