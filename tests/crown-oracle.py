"""Verify the real neutral-mode blade against CPU perspective projection.

Read the actual production VBO and element list for one isolated leaf. Project
the 10 triangles independently over pixel centres, recover perspective-correct
local coordinates, trim the two margins, then compare the result to GLES.
"""
from pathlib import Path
import os, sys,json
os.environ["OPENBLAS_NUM_THREADS"]="1"
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation
p=Path(sys.argv[1])
c=json.loads((p/'commands.json').read_text())
W,H=c["w"],c["h"]
buf=[];idx=[];poses=[];vp=None;vpIds=set()
for k,a,r in c["calls"]:
    if k=='bufferData':
        file=p/(str(a[1]['f'])+'.bin')
        if a[0]=='ARRAY_BUFFER' and file.stat().st_size==36*11:
            buf.append(np.fromfile(file,dtype=np.uint8).reshape(11,36))
        if a[0]=='ELEMENT_ARRAY_BUFFER' and file.stat().st_size==30*4:
            idx.append(np.fromfile(file,dtype=np.uint32).reshape(10,3))
    if k=='getUniformLocation' and a[1]=='vp':vpIds.add(r['ref'])
    if k=='uniformMatrix4fv' and a[0]['ref'] in vpIds:vp=np.array(a[2]).reshape(4,4)
    if k=='snapshot':poses.append((a[0],vp))
assert len(buf)==len(idx)==1 and len(poses)==41
data=buf[0]
P=data.view(np.float32)[:,:3].astype(float)
D=data.view(np.int8)[:,32:].astype(float)
U=D[:,:2]/[64,1]
K=data.view(np.int16)[0,11]/16000
C=data[0,31]/255
T=D[0,3]/400
reports=[]
for name,vp in poses[:21]:
    clip=P@vp[:3]+vp[3]
    xy=(1+clip[:,:2]/clip[:,3,None]*[1,-1])*[W*.5,H*.5]
    assert np.min(xy)>0 and np.max(xy[:,0])<W and np.max(xy[:,1])<H
    mask=np.zeros((H,W),bool)
    for f in idx[0]:
        tri=xy[f];left,top=np.floor(tri.min(0)).astype(int)
        right,bottom=np.ceil(tri.max(0)).astype(int)
        r,c=np.mgrid[top:bottom,left:right]
        B=np.stack([c+.5,r+.5,np.ones_like(c)],axis=-1)@np.linalg.inv(np.c_[tri,np.ones(3)])
        hit=np.min(B,axis=-1)>=0
        if D[f[0],2]==0:
            q=B/clip[f,3]
            uv=(q@U[f])/q.sum(-1,keepdims=True)
            u=uv[:,:,0];x=uv[:,:,1]
            shift=np.clip((.53-C)*.38+(K-1)*.11+.17*T*np.sign(x),-.19,.19)
            y=2*u-1+shift*(4*u*(1-u))**3
            hit&=np.abs(x)<=1-y*y
        mask[top:bottom,left:right]|=hit
    rgb=np.int16(Image.open(p/(name+'.png')))
    seen=(rgb[:,:,0]-rgb[:,:,2])>1
    st=np.ones((3,3),bool)
    missing=int((mask&~binary_dilation(seen,st)).sum())
    excess=int((seen&~binary_dilation(mask,st)).sum())
    reports.append(dict(pose=name,pixels=int(seen.sum()),different=int((mask^seen).sum()),missing=missing,excess=excess))
r=dict(views=len(reports),pixelCentres=W*H,triangles=10,allowance="one pixel Chebyshev",
         maxDifference=max(k['different'] for k in reports),
         maxMissing=max(k['missing'] for k in reports),maxExcess=max(k['excess'] for k in reports),samples=reports)
print(json.dumps(r,indent=2))
assert r["maxMissing"]<=2 and r["maxExcess"]<=2
