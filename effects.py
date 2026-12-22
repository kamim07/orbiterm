"""Build small pixel animation strips. Python is only used at build time."""
from math import sin, cos, pi, tau
from pathlib import Path
from PIL import Image, ImageDraw

W,H = 144,72
ink,ice,gold,mint,pink = '#131e40','#94dbff','#ffd080','#85efcb','#ff99bb'
colors = [ice,'#dfabff',mint,'#809cff','#ff9169',gold]

def star(d,x,y,r,c):
    x,y,r = round(x),round(y),round(r)
    if r<1: return
    d.line((x-r,y,x+r,y),c)
    d.line((x,y-r-1,x,y+r+1),c)
    if r>=3:
        d.rectangle((x-1,y-1,x+1,y+1),'#fff5d8')

def visitor(d,x,y,t,king=False):
    x,y=round(x),round(y)
    d.ellipse((x-10,y-12,x+10,y+4),ink,ice)
    d.ellipse((x-6,y-9,x+6,y+2),mint)
    for k in [-3,3]:
        d.ellipse((x+k-1,y-6,x+k+1,y-3),ink)
    d.ellipse((x-18,y-1,x+18,y+7),'#6764ab',ice)
    for j in range(5):
        a=x-12+j*6
        d.rectangle((a-1,y+2,a+1,y+3),gold if int(t*15)%5==j else pink)
    for j in [-6,0,6]:
        d.line((x+j,y+8,x+j,y+9+round(3*sin(t*40+j))),mint)
    if king:
        d.polygon([(x-6,y-12),(x-7,y-19),(x-3,y-16),(x,y-21),
                   (x+3,y-16),(x+7,y-19),(x+6,y-12)],gold)
        d.point((x,y-15),pink)

def frame(event,t):
    im=Image.new('RGBA',(W,H))
    d=ImageDraw.Draw(im)
    x=165-188*t
    y=35+10*sin(t*tau)
    if event=='commit':
        # A single glint opens into a tiny constellation.
        s=sin(pi*t)
        star(d,86-14*t,48-13*t,6*s,gold)
        for j in range(5):
            a=tau*j/5+.4
            star(d,78+18*t*cos(a),40+15*t*sin(a),1.7*s,ice if j%2 else mint)
    elif event in (0,1,2,3,4,5,7):
        c=gold if event==7 else colors[event]
        for k in range(2 if event==5 else 1):
            a,b=x+k*21,12+42*t-k*13
            for j in range(16):
                d.point((round(a+2*j),round(b-.45*j+sin(j*3+t*40)*j/6)),c)
            if event in (4,7):
                d.ellipse((a-6,b-6,a+6,b+6),'#a95341' if event==4 else '#dc983a',c)
                d.arc((a-4,b-4,a+3,b+4),110,270,c,2)
            star(d,a,b,4+sin(10*pi*t),c)
    elif event in (6,9,11,13):
        visitor(d,x,y,t,event==9)
        if event==11:
            for k in [-1,1]: visitor(d,x+34,y+k*17,t+.2)
        if event==13:
            d.rectangle((x+21,y-5,x+36,y+5),gold,ink)
            d.line((x+21,y-5,x+28,y+2,x+36,y-5),ink)
    elif event==8:
        for j,line in enumerate(['001000100','000101000','011111110','110111011','111111111','101111101','101000101']):
            for k,p in enumerate(line):
                if p=='1':
                    a,b=x+k*3,y+j*3
                    d.rectangle((a,b,a+2,b+2),colors[1])
        for k in [2,6]:
            a=x+k*3
            d.line((a,y+21,a+(-1 if int(t*10)%2 else 1)*4,y+24),mint,2)
    elif event==10:
        r=round(14*sin(pi*t))
        d.ellipse((72-r,36-r,72+r,36+r),'#09071b',colors[1],2)
        for j in range(24):
            a=j*2.4+10*t
            u=16+41*((j/24-t*1.5)%1)
            star(d,72+u*cos(a),36+.4*u*sin(a),1,gold if j%2 else colors[1])
    elif event==12:
        d.arc((x-8,y-2,x+37,y+19),260,160,gold,4)
        d.ellipse((x-10,y-8,x+10,y+10),ink,ice)
        for k in [-1,1]:
            d.polygon([(x+9*k,y),(x+9*k,y-13),(x+2*k,y-6)],ice)
            d.rectangle((x+4*k-1,y,x+4*k+1,y+2),gold)
        d.point((x,y+4),pink)
    else:
        a=round(8+150*t)
        d.polygon([(a,36),(a-14,29),(a-10,36),(a-14,43)],ice)
        d.line((a-11,36,a-19,36),gold,3)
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
        n=12 if event=='commit' else 32
        sheet=Image.new('RGBA',(W,H*n))
        for i in range(n):
            sheet.paste(frame(event,i/(n-1)),(0,i*H))
        sheet.save(target/(str(event)+'.png'),optimize=True)
