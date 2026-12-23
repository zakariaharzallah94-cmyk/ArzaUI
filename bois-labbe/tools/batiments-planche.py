import sys
from PIL import Image
o,*f=sys.argv[1:]; I=[Image.open(x).convert('RGB') for x in f]; w,h=I[0].size; P=Image.new('RGB',(w*2,h*((len(I)+1)//2)))
for i,m in enumerate(I): P.paste(m,(w*(i%2),h*(i//2)))
P.save(o,quality=88)
