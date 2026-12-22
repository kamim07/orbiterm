"""A 4-pixel dot grid. Only the moving part of the sky is redrawn."""
from math import sin, cos, tau, pi
from random import Random
from PIL import Image, ImageDraw, ImageChops, GifImagePlugin

colors = bytes.fromhex('050b11 0d384d 116981 10a6bf 60dcdf c8f4ed 535184 907eb6 f9b680 ffe6af 253358 205570 8cbccf de8196 143454')

def canvas(size):
    im = Image.new('P',size)
    im.putpalette(colors)
    return im

def space():
    im = canvas((320,180))
    d = ImageDraw.Draw(im)
    rng = Random(14)
    for _ in range(420):
        x,y = rng.randrange(320),rng.randrange(180)
        d.point((x,y),rng.choice([1,2,6,11]) if x>135 else 1)
    for x,y in [(164,48),(210,122),(286,71),(185,145),(300,26),(230,16)]:
        d.line((x-1,y,x+1,y),2)
        d.line((x,y-2,x,y+2),2)
        d.point((x,y),5)
    # Crescent and orbital rings
    ring = canvas((84,62))
    p = ImageDraw.Draw(ring)
    p.ellipse((6,24,78,38),outline=6)
    p.ellipse((25,14,59,48),10,7)
    p.arc((27,16,57,46),155,264,8,2)
    for i in range(150):
        x,y = rng.randrange(-16,17),rng.randrange(-16,17)
        if x*x+y*y<248:
            p.point((42+x,31+y),6 if x+y < -4 else 1)
    p.arc((6,24,78,38),0,180,8)
    p.arc((10,25,74,37),0,180,7)
    ring = ring.rotate(24)
    im.paste(ring,(154,7),ring.convert('L').point(lambda c:255 if c else 0))
    return im

def explorer(t,i):
    im = canvas((94,94))
    d = ImageDraw.Draw(im)
    def box(rect,fill,edge=3,r=3):
        d.rounded_rectangle(rect,r,fill,edge)
    box((51,37,66,65),11,4)
    box((62,42,67,55),6,8)
    for j,x in enumerate((32,47)):
        y = 75+round(3*sin(t+j*pi))
        box((x,59,x+11,y),2,4)
        box((x-4,y-3,x+11,y+4),11,4)
        d.line((x,y-6,x+10,y-6),8,2)
    box((31,39,59,64),3,4,6)
    box((35,46,51,57),1,5)
    d.line((38,49,45,49),4,2)
    d.line((38,53,40,53),8)
    d.point((48,53),9)
    lift = sin(pi*(i-19)/14)**2 if 19<i<33 else 0
    for start,bend,end in [((31,46),(22,49),(13+round(lift*5*sin(i)),44-round(lift*13))),
                           ((58,45),(68,51),(73,58+round(2*sin(t))))]:
        for width,color in [(11,4),(9,2),(5,3)]:
            d.line([start,bend,end],color,width,joint='curve')
        x,y = end
        box((x-5,y-4,x+4,y+4),11,5,4)
    # Helmet, layered visor and two amber reflections
    d.ellipse((23,8,65,45),3,5,2)
    d.arc((26,11,62,42),196,293,4,3)
    box((22,22,27,35),2,4)
    box((58,21,66,34),11,4)
    box((24,17,56,40),0,8,10)
    d.arc((27,20,53,37),177,279,3,2)
    d.arc((29,22,51,35),28,134,11)
    d.line((31,25,35,22),5,2)
    d.line((45,28,49,28),8)
    d.line((47,26,47,30),9)
    return im.rotate(-15+5*sin(t))

def export():
    sky = space()
    # The same dot mask is reused for each cropped difference.
    mask = Image.new('1',(1280,720))
    dot = ImageDraw.Draw(mask)
    for y in range(0,720,4):
        for x in range(0,1280,4):
            dot.rectangle((x,y,x+1,y+1),1)
    with open('dots.gif','wb') as out:
        out.writelines(GifImagePlugin.getheader(canvas(mask.size),info={'loop':0})[0])
        for i in range(60):
            t = tau*i/60
            im = sky.copy()
            d = ImageDraw.Draw(im)
            x,y = 250+round(5*cos(t)),96+round(5*sin(t))
            d.line([(x+(320-x)*u/70,y+8+u*.55+9*sin(u/11+.4*sin(t))) for u in range(71)],2)
            suit = explorer(t,i)
            im.paste(suit,(x-47,y-47),suit.convert('L').point(lambda c:255 if c else 0))
            if 14<=i<=23:
                a,b = 303-(i-14)*7,13+(i-14)*4
                d.line((a,b,a+13,b-7),3)
                d.line((a-2,b,a+2,b),8)
                d.line((a,b-2,a,b+2),9)
            if 27<=i<=36:
                d.polygon([(x-42,73-i),(x-42,70-i),(x-40,69-i),(x-38,71-i),
                           (x-36,69-i),(x-34,70-i),(x-34,73-i),(x-38,77-i)],13)
            delta = ImageChops.difference(im,prev) if i else None
            rect = delta.getbbox() if i else (0,0,320,180)
            tile = im.crop(rect)
            if i:
                tile.paste(15,mask=delta.crop(rect).point([255]+[0]*255,'L'))
            size = (tile.width*4,tile.height*4)
            dots = canvas(size)
            if i:
                dots.paste(15,(0,0,*size))
            dots.paste(tile.resize(size,0),mask=mask.crop((0,0,*size)))
            out.writelines(GifImagePlugin.getdata(dots,offset=(rect[0]*4,rect[1]*4),duration=240,disposal=1,transparency=15))
            prev = im
        out.write(b';')

if __name__=='__main__':
    export()
