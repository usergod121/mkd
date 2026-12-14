from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.merge import Merger
from pathlib import Path
import re,tempfile
folder=Path('node_modules/@fontsource-variable/noto-serif-sc')
text=''.join(Path(f).read_text(encoding='utf-8') for f in ['src/story.ts','src/main.tsx','src/Reading.tsx','src/poem.ts','src/Workshop.tsx'])
need=set(ord(c) for c in text if ord(c)>500)
with tempfile.TemporaryDirectory() as tmp:
 files=[]
 for p in (folder/'files').glob('*.woff2'):
  font=TTFont(p)
  keep=set(font.getBestCmap())&need
  if not keep:continue
  need-=keep
  f=instantiateVariableFont(font,{'wght':450})
  opts=subset.Options()
  opts.layout_features=[]
  sub=subset.Subsetter(options=opts)
  sub.populate(unicodes=keep)
  sub.subset(f)
  for tag in ['GPOS','GSUB','GDEF','BASE','vhea','vmtx','VORG']:
   if tag in f:del f[tag]
  f.flavor=None
  out=Path(tmp)/(p.stem+'.ttf')
  f.save(out)
  files.append(str(out))
 result=Merger().merge(files)
 result.flavor='woff2'
 result.save('public/story/story-sc.woff2')
 print('glyphs',len(result.getBestCmap()),'missing',len(need))
