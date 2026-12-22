"""Build small pixel animation strips. Python is only used at build time."""
from math import sin, cos, pi, tau
from pathlib import Path
from PIL import Image, ImageDraw, ImageColor

W,H = 144,72
ink,ice,gold,mint,pink = '#131e40','#94dbff','#ffd080','#85efcb','#ff99bb'
colors = [ice,'#dfabff',mint,'#809cff','#ff9169',gold]
pearl,plum,teal='#fff5dd','#504578','#327189'

def blend(a,b,k):
    k=round(8*k)/8
    return tuple(round(x+(y-x)*k) for x,y in zip(ImageColor.getrgb(a),ImageColor.getrgb(b)))

def wake(d,x,y,t,c,slope=0):
    # Three tapered, phase-shifted ribbons. Specks drift away from the centerline.
    for i in range(54,0,-1):
        k=i/54
        a=round(x+i)
        b=y+i*slope+3*k*sin(8*k+12*t)
        for j in (-1,0,1):
            v=round(b+j*(1+k*4)*cos(k*4+10*t))
            if not j or (i+int(22*t))%9<6:
                d.point((a,v),blend(c if not j else '#9387dc',ink,k**.65))
    for j in range(14):
        k=(j*.618+t*2)%1
        a,b=x+54*k,y+54*k*slope+(3+7*k)*sin(j*8.2+t*5)
        if j%4: d.point((a,b),blend(c,ink,k))
        else: star(d,a,b,1.6*sin(pi*k),blend(c,plum,k))

def star(d,x,y,r,c):
    x,y,r = round(x),round(y),round(r)
    if r<1: return
    d.line((x-r,y,x+r,y),c)
    d.line((x,y-r-1,x,y+r+1),c)
    if r>=3:
        d.rectangle((x-1,y-1,x+1,y+1),'#fff5d8')

def visitor(d,x,y,t,king=False):
    x,y=round(x),round(y)
    wake(d,x+10,y+5,t,mint,-.10)
    for j in [-7,0,7]:
        length=round(4+2*sin(37*t+j))
        d.polygon([(x+j-2,y+7),(x+j+2,y+7),(x+j-1,y+9+length)],teal)
        d.line((x+j,y+8,x+j,y+8+length//2),mint)
    d.ellipse((x-13,y-14,x+13,y+7),'#225476',ice)
    d.ellipse((x-11,y-12,x+11,y+5),'#162946')
    d.arc((x-11,y-12,x+11,y+7),205,265,pearl,2)
    d.line((x+8,y-8,x+10,y-5),'#729dcc')
    d.line((x,y-9,x-2,y-13),mint)
    d.ellipse((x-3,y-15,x-1,y-13),gold)
    d.ellipse((x-7,y-9,x+6,y+3),'#42af98')
    d.ellipse((x-7,y-9,x+5,y+1),mint)
    for k in [-3,3]:
        if .36<t<.43: d.line((x+k-2,y-4,x+k,y-4),ink)
        else:
            d.ellipse((x+k-2,y-7,x+k,y-3),ink)
            d.point((x+k-1,y-6),pearl)
        d.point((x+k-1,y-2),pink)
    d.ellipse((x-16,y,x+16,y+10),ink,teal)
    d.line((x-7,y+8,x+7,y+8),mint)
    d.ellipse((x-21,y-1,x+21,y+7),plum,ice)
    d.arc((x-20,y-1,x+20,y+7),180,335,'#dae7ff',2)
    d.line((x-11,y,x+11,y),'#897ed1')
    for j in range(7):
        a=x-15+j*5
        d.rectangle((a-1,y+3,a+1,y+4),[gold,pearl,pink,'#8170bb'][min(3,(j+int(t*18))%7)])
    if king:
        d.polygon([(x-6,y-15),(x-7,y-22),(x-3,y-19),(x,y-24),
                   (x+3,y-19),(x+7,y-22),(x+6,y-15)],gold)
        d.rectangle((x-1,y-19,x+1,y-17),pink)

def frame(event,t):
    im=Image.new('RGBA',(W,H))
    d=ImageDraw.Draw(im)
    x=166-194*t
    y=35+7*sin(t*tau)
    if event=='commit':
        # A single glint opens into a tiny constellation.
        s=sin(pi*t)
        for j in range(25):
            a=tau*j/25+.55*t
            if j%3 and .10<t<.85:
                d.point((78+24*t*cos(a),39+11*t*sin(a)),blend(gold,plum,t))
        star(d,78,39,7*s,gold)
        for j in range(6):
            a=tau*j/6+.8*t
            star(d,78+21*t*cos(a),39+18*t*sin(a),1.9*s,ice if j%2 else mint)
    elif event in (0,1,2,3,4,5,7):
        c=gold if event==7 else colors[event]
        for k in range(2 if event==5 else 1):
            a,b=x+k*21,12+42*t-k*13
            wake(d,a,b,t,c,-.23)
            if event in (4,7):
                d.ellipse((a-7,b-7,a+7,b+7),'#a95341' if event==4 else '#dc983a',c)
                d.arc((a-6,b-6,a+6,b+6),110,270,pearl,2)
                for j in range(3):
                    u,v=a+4*cos(11*t+2*j),b+4*sin(11*t+2*j)
                    d.ellipse((u-1,v-1,u+1,v+1),'#824934')
                star(d,a-4,b-4,2+sin(t*25),pearl)
            else:
                d.polygon([(a-4,b),(a,b-5),(a+5,b),(a,b+5)],c)
                star(d,a,b,6+sin(10*pi*t),pearl)
    elif event in (6,9,11,13):
        if event==11:
            for k in [-1,1]: visitor(d,x+31,y+k*17,t+.2)
        visitor(d,x,y,t,event==9)
        if event==13:
            a,b=x+30,y-5+4*cos(t*18)
            d.rectangle((a-8,b-5,a+8,b+5),pearl,gold)
            d.line((a-8,b-5,a,b+1,a+8,b-5),plum)
            d.rectangle((a-1,b,a+1,b+2),pink)
    elif event==8:
        wake(d,x+14,y+9,t,colors[1])
        for j,line in enumerate(['001000100','000101000','011111110','110111011','111111111','101111101','101000101']):
            for k,p in enumerate(line):
                if p=='1':
                    a,b=x+k*3,y+j*3
                    d.rectangle((a,b,a+2,b+2),[pink,pink,pearl,colors[1],colors[1],'#9572dc','#71559e'][j])
        for k in [2,6]:
            d.rectangle((x+3*k,y+9,x+3*k+2,y+11),ink)
        for k in [2,6]:
            a=x+k*3
            d.line((a,y+21,a+(-1 if int(t*10)%2 else 1)*4,y+24),mint,2)
    elif event==10:
        r=round(14*sin(pi*t))
        for j in range(110):
            a=tau*j/110
            d.point((72+2.4*r*cos(a),36+.55*r*sin(a)-.6*r*cos(a)),gold)
        d.ellipse((72-r,36-r,72+r,36+r),'#09071b',colors[1],2)
        for j in range(60):
            a=pi*j/60
            d.line((72+2*r*cos(a),36+.35*r*sin(a)-.5*r*cos(a),72+2*r*cos(a),37+.35*r*sin(a)-.5*r*cos(a)),pearl)
        for j in range(24):
            a=j*2.4+10*t
            u=16+41*((j/24-t*1.5)%1)
            star(d,72+u*cos(a),36+.4*u*sin(a),1,gold if j%2 else colors[1])
    elif event==12:
        wake(d,x+10,y+8,t,pink)
        tail=[(x+8+j,y+8+4*sin(j*.25+14*t)) for j in range(22)]
        d.line(tail,gold,4)
        d.line(tail[-5:],pearl,4)
        d.ellipse((x-15,y-16,x+15,y+14),ink,ice)
        d.arc((x-13,y-14,x+13,y+11),210,280,pearl)
        d.ellipse((x-10,y-7,x+10,y+9),gold)
        for k in [-1,1]:
            d.polygon([(x+9*k,y),(x+9*k,y-11),(x+2*k,y-6)],gold)
            d.rectangle((x+4*k-1,y-2,x+4*k+1,y+1),ink)
            d.line((x+6*k,y+3,x+12*k,y+2),pearl)
        d.ellipse((x-5,y+2,x+5,y+7),pearl)
        d.point((x,y+3),ink)
        d.line((x-7,y+10,x+7,y+10),pink,2)
    else:
        a=round(8+150*t)
        d.polygon([(a,36),(a-10,31),(a-21,31),(a-16,36),(a-21,41),(a-10,41)],ice)
        d.polygon([(a-2,36),(a-8,33),(a-8,39)],pink)
        d.ellipse((a-14,34,a-10,38),ink,pearl)
        d.line((a-17,36,a-25-3*sin(t*60),36),gold,3)
        d.line((a-17,36,a-22,36),pearl)
        if t<.63:
            d.ellipse((98,30,110,42),'#995a42',gold)
            if t>.35: d.line((a,36,104,36),mint)
        else:
            for j in range(9):
                u=80*(t-.63)
                star(d,104+u*cos(j*2.4),36+u*sin(j*2.4),2,gold)
    return im

if __name__=='__main__':
    target=Path('effects')
    target.mkdir(exist_ok=True)
    for event in ['commit',*range(15)]:
        n=12 if event=='commit' else 48
        sheet=Image.new('RGBA',(W,H*n))
        for i in range(n):
            sheet.paste(frame(event,i/(n-1)),(0,i*H))
        # Use an indexed PNG with a single transparent entry.
        palette=[(0,0,0,0)]+[c for _,c in sheet.getcolors(256) if c[3]]
        lookup={c:i for i,c in enumerate(palette)}
        indexed=Image.new('P',sheet.size)
        # At least 17 palette entries keep both renderers on 8-bit indices.
        indexed.putpalette(bytes(v for c in palette for v in c[:3]).ljust(51,b'\0'))
        for y in range(0,sheet.height,H):
            part=sheet.crop((0,y,W,y+H))
            pixels=bytes(lookup[c] for c in part.get_flattened_data())
            indexed.paste(Image.frombytes('P',part.size,pixels),(0,y))
        indexed.save(target/(str(event)+'.png'),optimize=True,transparency=0)
