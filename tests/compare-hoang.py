from pathlib import Path
import sys, json, hashlib
from PIL import Image, ImageChops
def im(file):
 with Image.open(file) as f:return f.convert('RGB')
def change(p,q):
 d=ImageChops.difference(im(p),im(q));r,g,b=d.split()
 hist=ImageChops.lighter(ImageChops.lighter(r,g),b).histogram()
 return (sum(hist[1:]),sum(hist[13:]),max(i for i,x in enumerate(hist) if x))
def ledger(d):
 return [(p["name"],p["eye"],p["time"]) for p in json.loads((d/'ledger.json').read_text()) if p["name"]]
def qa(old,new):
 report={"base":"266a7133990b8f51c0cd737fcd1e5fe56b2b2483","env":"Mesa GLES3 llvmpipe, single sample, Linux. No Safari, iPhone, browser frame times or heat data.","referenceFrames":0,"pairs":{}}
 for suite in ("angles","seed","path","continuity","heritage","join","join-portrait","macro"):
  a,b=old/suite,new/suite
  la,lb=ledger(a),ledger(b)
  assert len(la)==len(lb)
  delta=0
  for (n,p,t),(n2,p2,t2) in zip(la,lb):
   assert n==n2 and abs(t-t2)<1e-8
   delta=max(delta,max(abs(x-y) for x,y in zip(p,p2)))
  assert delta<2e-6,(suite,delta)
  names=sorted(p.name for p in b.glob("*.png"))
  assert names and names==sorted(p.name for p in a.glob("*.png")),suite
  report["referenceFrames"]+=len(names)
  item=report["pairs"][suite]={"pairs":len(names),"maxCameraDelta":delta}
  if suite=="heritage":
   item["changes"]={name:change(a/name,b/name)[0] for name in names};assert not any(item["changes"].values())
  if suite=="continuity":
   for label,d in (("V17",a),("new",b)):
    transitions=[change(d/f,d/g) for f,g in zip(names,names[1:])]
    item[label]={"peakStepPixelsGt12":max(r[1] for r in transitions[1:]),"peakAnyPixels":max(r[0] for r in transitions)}
    if label=="new":assert not any(r[0] for r in transitions)
   assert item["V17"]["peakStepPixelsGt12"]>0
 for suite in ("retrace","isolated"):
  d=new/suite
  names=sorted(d.glob("trace-*.png"))
  assert len(names)==41
  q=[change(p,names[-1-i])[0] for i,p in enumerate(names[:20])]
  assert max(q)==0
  assert all(change(x,y)[0]>0 for x,y in zip(names,names[1:]))
  report[suite]={"forwardReturnPairs":len(q),"maxDifferentPixels":max(q),"leaf":2893}
 return report
if __name__=='__main__':
 print(json.dumps(qa(Path(sys.argv[1]),Path(sys.argv[2])),indent=2))
