"""Rebuild the original looping pixel scene with Python and Pillow."""
import math as m
import random
from PIL import Image, ImageDraw, GifImagePlugin, ImageChops

rng = random.Random(42)
W, H = 480, 270
stars = [(rng.randrange(W), rng.randrange(H), rng.random()*6.28)
         for _ in range(310)]
sky = Image.new('RGB', (W,H))
for y in range(H):
    for x in range(W):
        glow = m.exp(-((x-393)/119)**2-((y-125)/95)**2)
        sky.putpixel((x,y), (6+int(12*glow),10+int(11*glow),21+int(27*glow)))

# Spacesuit, articulated boots and copper-trimmed visor
def pilot(t):
    sprite = Image.new('RGBA',(60,60))
    d = ImageDraw.Draw(sprite)
    ink,blue,ice,gold = '#091025','#384975','#7996af','#ac714d'
    def box(rect, color, r=2):
        d.rounded_rectangle(rect,r,color,ink)
    box((31,23,44,40),blue)
    box((38,25,44,34),gold)
    for i,x in enumerate([19,29]):
        y = 45 + round(2*m.sin(t+i*m.pi))
        box((x,34,x+8,y),ice)
        box((x-3,y-4,x+8,y+2),blue)
        d.line((x-1,y-3,x+5,y-3),gold)
    box((18,22,37,37),ice,4)
    box((21,26,31,33),blue)
    d.line((23,29,26,29),'#68babc')
    d.point((29,29),gold)
    # Raise the glove, wave twice and ease back to the idle pose.
    phase = (t/m.tau*120-39)/26
    lift = m.sin(m.pi/2*max(0,min(1,5*phase,5*(1-phase))))**2
    swing = m.sin(4*m.pi*phase)
    dx = round(-10+lift*(-3+3*swing))
    dy = round((1-lift)*(-4+2*m.sin(2*t))+lift*(-9-3*swing))
    for x,dx,dy in [(19,dx,dy), (36,7,6)]:
        end = x+dx,28+dy
        for width,color in [(9,ink),(7,ice)]:
            d.line([(x,28),end],color,width)
        a,b=end
        box((a-3,b-3,a+3,b+3),blue)
    box((14,3,40,25),ice,10)
    box((12,12,17,19),blue)
    box((37,12,42,19),blue)
    box((15,8,35,22),gold,6)
    box((16,9,34,21),'#102348',5)
    d.arc((17,10,33,20),180,280,'#62adbc',2)
    d.line((21,19,29,19),blue)
    d.point((29,13),'#e3ba77')
    return sprite.rotate(-19+6*m.sin(t))

def encounter(im, tick, x, y):
    draw = ImageDraw.Draw(im)
    def glow(a,b,color,strength):
        base = im.getpixel((a,b))
        draw.point((a,b),tuple(round(v+(w-v)*strength) for v,w in zip(base,color)))

    # Fade each segment separately so the tail follows the head.
    for i in range(33):
        u = (tick-27-i/6)/19
        if not 0 < u < 1:
            continue
        a,b = round(456-114*u),round(31+66*u)
        light = m.sin(m.pi*u)**0.65*(1-i/33)**1.5
        glow(a,b,(116,175,205),light)
        if i == 0:
            for j in range(-3,4):
                glow(a,b+j,(168,205,210),light*(1-abs(j)/4))
                glow(a+j,b,(168,205,210),light*(1-abs(j)/4))

    u = (tick-54)/19
    if 0 < u < 1:
        heart = ['0110110','1111111','1111111','0111110','0011100','0001000']
        for row,line in enumerate(heart):
            for col,pixel in enumerate(line):
                if pixel == '1':
                    glow(x-25+col,y-28-round(15*u)+row,(200,101,135),m.sin(m.pi*u)**0.7)

def frame(t, lite=False):
    im = sky.copy()
    d = ImageDraw.Draw(im)
    for i,(x,y,p) in enumerate(stars):
        shimmer = m.sin(t*2+p) if not lite and x>310 and 50<y<175 else m.sin(p)
        k = (0.15+0.85*(x/W)**2)*(0.72+0.28*shimmer)
        c = (9+int(100*k),15+int(119*k),29+int(134*k))
        d.point((x,y),c)
        if i%13==0 and x>245:
            d.line((x-1,y,x+1,y),c)
            d.line((x,y-2,x,y+2),c)
    # Ringed planet
    ring = Image.new('RGBA',(78,54))
    p = ImageDraw.Draw(ring)
    p.ellipse((5,21,73,35),outline='#604869',width=2)
    p.ellipse((23,11,55,43),'#644d77')
    p.ellipse((27,11,55,41),'#34375f')
    p.arc((23,11,55,43),150,265,'#965d71',2)
    p.arc((5,21,73,35),0,180,'#936477',2)
    ring = ring.rotate(21)
    im.paste(ring,(277,32),ring)
    x,y = 376+round(6*m.cos(t)),143+round(7*m.sin(t))
    def cable(u):
        if lite:
            return (376+104*u,149+47*u+13*m.sin(6*u)*m.sin(m.pi*u))
        return (x+(W-x)*u, y+6+47*u+13*m.sin(6*u+0.45*m.sin(t))*m.sin(m.pi*u))
    d.line([cable(i/128) for i in range(129)],'#475079')
    suit = pilot(t)
    im.paste(suit,(x-30,y-30),suit)
    if not lite:
        encounter(im,round(t/m.tau*120),x,y)
    return im

def export(name='orbit.gif', width=480, colors=255, step=1):
    size = (width,width*9//16)
    def sample(i):
        im = frame(i*m.tau/120,width<W)
        if width<W:
            im = im.resize(size,Image.Resampling.BOX)
            d = ImageDraw.Draw(im)
            if 30<=i<=48:
                x,y = 121-2*(i-30),8+i-30
                d.line((x,y,x+6,y-3),'#495477')
                d.point((x,y),'#9fcbd2')
            if 54<=i<=66:
                d.line((92,30,93,31,94,30),'#c86587')
        return im
    palette = sample(62).quantize(colors)
    classic = width==960
    if classic:
        # Preserve the original sky gradient and suit colors exactly.
        base = [c for _,c in sample(0).getcolors(255)]
        extras = [c for _,c in sample(62).getcolors(255) if c not in base]
        lut = (base+extras)[:255]
        palette.putpalette(bytes(v for c in lut for v in c))
        indices = {c:i for i,c in enumerate(lut)}
    if width<W:
        palette.putpalette(bytes.fromhex('070b16 0c0f22 11152d 151832 222947 334062 495477 617794 819fb3 644d77 936477 ae7959 c86587 74afcd 9fcbd2'))
    with open(name,'wb') as out:
        header = palette.resize(size,Image.Resampling.NEAREST) if classic else palette
        out.writelines(GifImagePlugin.getheader(header,info={'loop':0})[0])
        for i in range(0,120,step):
            rgb = sample(i)
            if not i and width==480:
                rgb.resize((960,540),Image.Resampling.NEAREST).quantize(256).save('orbit.png',optimize=True)
            if classic:
                current = rgb.quantize(colors)
                table = []
                for c in zip(*[iter(current.getpalette())]*3):
                    if c not in indices:
                        indices[c] = min(range(len(lut)),key=lambda j:sum((a-b)**2 for a,b in zip(c,lut[j])))
                    table.append(indices[c])
                current = current.point(table+[0]*(256-len(table)))
                current.putpalette(palette.getpalette())
            else:
                current = rgb.quantize(palette=palette,dither=Image.Dither.NONE)
            delta = ImageChops.difference(previous,current) if i else None
            rect = (delta.getbbox() or (0,0,1,1)) if i else (0,0,*current.size)
            tile = current.crop(rect)
            if i:
                tile.paste(colors,mask=delta.crop(rect).point([255]+[0]*255,'L'))
            offset = rect[:2]
            if classic:
                tile = tile.resize((tile.width*2,tile.height*2),Image.Resampling.NEAREST)
                offset = (rect[0]*2,rect[1]*2)
            out.writelines(GifImagePlugin.getdata(tile,offset=offset,duration=120*step,disposal=1,transparency=colors))
            previous = current
        out.write(b';')

if __name__ == '__main__':
    export('classic.gif',960)
    export()
    export('lite.gif',128,15,5)
