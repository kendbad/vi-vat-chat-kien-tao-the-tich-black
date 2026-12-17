
import sys, json, pathlib, os, time
from pathlib import Path
output=Path(sys.argv[1]).resolve()
os.environ['LP_NUM_THREADS']='1'
src=(Path(__file__).parent/'native.py').read_text()
src=src.replace("constants=dict(TEXTURE2=","constants=dict(DYNAMIC_DRAW=0x88e8,READ_FRAMEBUFFER=0x8ca8,DRAW_FRAMEBUFFER=0x8ca9,SCISSOR_TEST=0xc11,TEXTURE4=0x84c4,TEXTURE5=0x84c5,TEXTURE6=0x84c6,TEXTURE7=0x84c7,TEXTURE8=0x84c8,UNPACK_ALIGNMENT=0xcf5,RGBA16F=0x881a,HALF_FLOAT=0x140b,R16F=0x822d,RED=0x1903,R8=0x8229,TEXTURE_WRAP_R=0x8072,TEXTURE2=")
src=src.replace("refs={}","refs={};warm=False")
src=src.replace("    if k in ('createShader'",'''    if k=='warm':
        warm=bool(args[0])
    elif warm and k in ('drawElements','drawArrays'):
        pass
    elif k=='snapshot':
        from PIL import Image
        gl.glFinish()
        q=c.create_string_buffer(W*H*4)
        gl.glReadPixels(0,0,W,H,0x1908,0x1401,q)
        Image.frombytes('RGBA',(W,H),q.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(output/(args[0]+'.png'))
    elif k in ('createShader' ''')
src=src.replace("elif k in ('vertexAttribPointer','drawElements'):","""elif k=='drawElements':
        for i in range(0,args[1],24576):
            gl.glDrawElements(args[0],min(24576,args[1]-i),args[2],P(args[3]+4*i))
            gl.glFinish()
    elif k=='vertexAttribPointer':""")
src=src.replace("if k in ('createShader' ,","if k in ('createShader',")
src=src.replace("    else:getattr(gl,func)(*args)","    else:getattr(gl,func)(*args)")
src=src.replace("    elif k=='bufferData':", """    elif k=='uniform4fv':
        gl.glUniform4fv(args[0],1,(F*4)(*args[1]))
    elif k=='bufferSubData':
        target,off,b=args
        if isinstance(b,list):raise RuntimeError('Expected raw bytes for bufferSubData')
        gl.glBufferSubData(target,c.c_ssize_t(off),c.c_ssize_t(len(b)),b)
    elif k=='bufferData' and isinstance(args[1],int):
        gl.glBufferData(args[0],c.c_ssize_t(args[1]),None,args[2])
    elif k=='bufferData':""")
src=src.replace('    elif k.startswith(\'create\'):', '''    elif k in ('deleteVertexArray','deleteBuffer','deleteFramebuffer','deleteTexture'):
        value=U(args[0]);getattr(gl,func+'s')(1,c.byref(value))
    elif k.startswith('create'):''')
src=src[:src.index("pixels=c.create_string_buffer")]
# Optional matched replay telemetry. No branch of this benchmark runs in
# the Site. Measure full command-stream elapsed time after warm-up, not FPS.
if os.getenv("VMM_COST"):
    begin=src.index("        from PIL import Image")
    end=src.index("    elif k=='createShader'",begin) if "    elif k=='createShader'" in src[begin:] else src.index("    elif k in ('createShader'",begin)
    src=src[:begin]+"""        gl.glFinish()
        perf.append((args[0],round(1000*(time.perf_counter()-clock),3)))
        clock=time.perf_counter()
"""+src[end:]
    # Do not serialize extra sub-draws in the matched cost test.
    begin=src.index("        for i in range(0,args[1],24576):")
    end=src.index("    elif k=='vertexAttribPointer'",begin)
    src=src[:begin]+"        gl.glDrawElements(args[0],args[1],args[2],P(args[3]))\n"+src[end:]
    clock=time.perf_counter()
    perf=[]
sys.argv=['native.py',str(output),'readback.png']
exec(src)
if os.getenv("VMM_COST"):
    from statistics import median
    runs=sorted(t for n,t in perf[3:])
    result=dict(backend='Linux Mesa GLES3 software, single thread, synchronous, no frame capture or I/O of images',viewport=[W,H],excludedWarmup=3,samples=len(runs),
        medianMs=median(runs),p95Ms=runs[int(len(runs)*.95)-1],maxMs=max(runs),raw=perf)
    Path(os.environ["VMM_COST"]).write_text(json.dumps(result,indent=2))
    print({k:v for k,v in result.items() if k!='raw'})

