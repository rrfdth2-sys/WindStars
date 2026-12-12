import random,math
from PIL import Image,ImageDraw,ImageFilter
r=random.Random(71)
im=Image.new('RGB',(1024,1024),(170,170,170))
g=ImageDraw.Draw(im,'RGBA')
for i in range(38000):
 x=r.randrange(1024);y=r.randrange(1024);s=r.uniform(1,46) if i<18000 else r.uniform(.2,9);a=math.sin(y*.012)*.78+r.uniform(-.54,.54)
 c=r.choice([(255,249,217,42),(44,84,112,33),(245,237,204,28),(189,206,168,43)])
 for X in [x,x+1024 if x<75 else x-1024]:
  for Y in [y,y+1024 if y<70 else y-1024]:
   g.polygon([(X-s,Y-a*s),(X,Y-s*.22),(X+s,Y+a*s),(X-.3*s,Y+.19*s)],c)
im.filter(ImageFilter.GaussianBlur(.6)).save('tools/strokes.png')
