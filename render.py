"""Rebuild the original looping pixel scene with Python and Pillow."""
import math as m
import random
from PIL import Image, ImageDraw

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
    for x,dx,dy in [(19,-10,-4+round(2*m.sin(2*t))), (36,7,6)]:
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

def frame(t):
    im = sky.copy()
    d = ImageDraw.Draw(im)
    for i,(x,y,p) in enumerate(stars):
        k = (0.15+0.85*(x/W)**2)*(0.72+0.28*m.sin(t*2+p))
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
        return (x+(W-x)*u, y+6+47*u+13*m.sin(6*u+0.45*m.sin(t))*m.sin(m.pi*u))
    d.line([cable(i/128) for i in range(129)],'#475079')
    suit = pilot(t)
    im.paste(suit,(x-30,y-30),suit)
    return im.resize((960,540),Image.Resampling.NEAREST)

frames = [frame(i*m.tau/120) for i in range(120)]
frames[0].save('orbit.png')
frames[0].save('orbit.gif',save_all=True,append_images=frames[1:],duration=120,loop=0,disposal=1)
