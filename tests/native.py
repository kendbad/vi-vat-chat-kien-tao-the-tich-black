"""Replay Form Lab's captured render command stream through Linux GLES3.
No browser or device is simulated. See native.mjs for the recorder."""
import ctypes as c, json, pathlib, os, sys, zlib, struct
os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('MESA_SHADER_CACHE_DISABLE','true')
P,I,U,F,B,S=c.c_void_p,c.c_int,c.c_uint,c.c_float,c.c_ubyte,c.c_char_p
D=pathlib.Path(sys.argv[1])
commands=json.loads((D/'commands.json').read_text())
W,H=commands['w'],commands['h']
egl=c.CDLL('libEGL.so.1');gl=c.CDLL('libGLESv2.so.2')
def api(lib,name,result,args):
    fn=getattr(lib,name)
    fn.restype=result;fn.argtypes=args
    return fn
dpy=api(egl,'eglGetDisplay',P,[P])(None)
assert api(egl,'eglInitialize',U,[P,P,P])(dpy,None,None)
def arr(*v):return (I*len(v))(*v)
cfg=P();count=I()
for samples in (0,):
    a=arr(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3026,8,0x3031,samples,0x3038)
    assert api(egl,'eglChooseConfig',U,[P,P,P,I,P])(dpy,a,c.byref(cfg),1,c.byref(count))
    if count.value:break
assert count.value
surf=api(egl,'eglCreatePbufferSurface',P,[P,P,P])(dpy,cfg,arr(0x3057,W,0x3056,H,0x3038))
ctx=api(egl,'eglCreateContext',P,[P,P,P,P])(dpy,cfg,None,arr(0x3098,3,0x3038))
assert api(egl,'eglMakeCurrent',U,[P,P,P,P])(dpy,surf,surf,ctx)
samples=int(os.environ.get('GLES_SAMPLES','0'))
if samples:
    # GLES allows resolving a multisampled attachment, but not all drivers
    # resolve a multisampled pbuffer. Use an explicit WebGL-style backbuffer.
    multisampled=U()
    gl.glGenFramebuffers(1,c.byref(multisampled))
    gl.glBindFramebuffer(0x8d40,multisampled)
    for attachment,fmt in ((0x8ce0,0x8058),(0x821a,0x88f0)):
        obj=U();gl.glGenRenderbuffers(1,c.byref(obj));gl.glBindRenderbuffer(0x8d41,obj)
        gl.glRenderbufferStorageMultisample(0x8d41,samples,fmt,W,H)
        gl.glFramebufferRenderbuffer(0x8d40,attachment,0x8d41,obj)
    assert gl.glCheckFramebufferStatus(0x8d40)==0x8cd5
print(api(gl,'glGetString',S,[U])(0x1F01).decode(),'native GLES, samples',samples)
constants=dict(TEXTURE2=0x84c2,TEXTURE3=0x84c3,DEPTH_COMPONENT=0x1902,COLOR_ATTACHMENT0=0x8ce0,NEAREST=0x2600,TEXTURE0=0x84c0,TEXTURE1=0x84c1,TEXTURE_3D=0x806f,TEXTURE_2D=0xde1,RGBA8=0x8058,RGBA=0x1908,UNSIGNED_BYTE=0x1401,
DEPTH_COMPONENT24=0x81a6,TEXTURE_MIN_FILTER=0x2801,TEXTURE_MAG_FILTER=0x2800,LINEAR=0x2601,TEXTURE_COMPARE_MODE=0x884c,
COMPARE_REF_TO_TEXTURE=0x884e,TEXTURE_COMPARE_FUNC=0x884d,LEQUAL=0x203,TEXTURE_WRAP_S=0x2802,TEXTURE_WRAP_T=0x2803,
CLAMP_TO_EDGE=0x812f,FRAMEBUFFER=0x8d40,DEPTH_ATTACHMENT=0x8d00,NONE=0,ARRAY_BUFFER=0x8892,ELEMENT_ARRAY_BUFFER=0x8893,
SHORT=0x1402,BYTE=0x1400,FLOAT=0x1406,STATIC_DRAW=0x88e4,TRIANGLES=4,UNSIGNED_INT=0x1405,DEPTH_BUFFER_BIT=0x100,STENCIL_BUFFER_BIT=0x400,
DEPTH_TEST=0xb71,POLYGON_OFFSET_FILL=0x8037,STENCIL_TEST=0xb90,ALWAYS=0x207,KEEP=0x1e00,INVERT=0x150a,
EQUAL=0x202,BLEND=0xbe2,SRC_ALPHA=0x302,ONE_MINUS_SRC_ALPHA=0x303,LINES=1,VERTEX_SHADER=0x8b31,FRAGMENT_SHADER=0x8b30,ONE=1,POINTS=0)
def resolve(a):
    if isinstance(a,dict):
        if 'ref' in a:return refs[a['ref']]
        return (D/(str(a['f'])+'.bin')).read_bytes()
    if isinstance(a,str):return constants.get(a,a)
    if a is None:return 0
    return a
refs={}
for k,raw,ref in commands['calls']:
    args=list(map(resolve,raw))
    if samples and k=='bindFramebuffer' and raw[-1] is None:args[-1]=multisampled.value
    func='gl'+k[0].upper()+k[1:];res=None
    if k in ('createShader','createProgram','getUniformLocation'):
        if k=='getUniformLocation':args[-1]=args[-1].encode()
        res=getattr(gl,func)(*args)
    elif k.startswith('create'):
        x=U();getattr(gl,func.replace('Create','Gen')+'s')(1,c.byref(x));res=x.value
    elif k=='shaderSource':
        s=S(args[1].encode());gl.glShaderSource(args[0],1,c.byref(s),None)
    elif k in ('compileShader','linkProgram'):
        getattr(gl,func)(*args);typ='Shader' if k=='compileShader' else 'Program'
        ok=I();getattr(gl,'glGet'+typ+'iv')(args[0],0x8b81 if typ=='Shader' else 0x8b82,c.byref(ok))
        if not ok.value:
            buf=c.create_string_buffer(8192);getattr(gl,'glGet'+typ+'InfoLog')(args[0],8192,None,buf)
            raise RuntimeError(buf.value.decode())
    elif k=='uniformMatrix4fv':gl.glUniformMatrix4fv(args[0],1,0,(F*16)(*args[-1]))
    elif k=='uniform3fv':gl.glUniform3fv(args[0],1,(F*3)(*args[1]))
    elif k=='uniform2fv':gl.glUniform2fv(args[0],1,(F*2)(*args[1]))
    elif k=='uniform1f':gl.glUniform1f(args[0],F(args[1]))
    elif k=='drawBuffers':gl.glDrawBuffers(len(args[0]),arr(*map(resolve,args[0])))
    elif k=='polygonOffset':gl.glPolygonOffset(*map(F,args))
    elif k=='clear':gl.glClear(args[0] or 0x500)
    elif k=='bufferData':
        target,b,usage=args
        if isinstance(b,list):b=struct.pack('f'*len(b),*b)
        gl.glBufferData(target,c.c_ssize_t(len(b)),b,usage)
    elif k in ('vertexAttribPointer','drawElements'):getattr(gl,func)(*args[:-1],P(args[-1]))
    else:getattr(gl,func)(*args)
    if ref:refs[ref['ref']]=res
    err=gl.glGetError()
    if err:raise RuntimeError((k,str(err)))
if samples:
    # Reading a multisampled pbuffer directly is invalid on Mesa. Resolve
    # colour (only) to an RGBA8 attachment, as a browser compositor would.
    resfb=U();tex=U()
    gl.glGenFramebuffers(1,c.byref(resfb));gl.glGenTextures(1,c.byref(tex))
    gl.glBindTexture(0x0de1,tex)
    gl.glTexStorage2D(0x0de1,1,0x8058,W,H)
    gl.glBindFramebuffer(0x8ca9,resfb) # DRAW_FRAMEBUFFER
    gl.glFramebufferTexture2D(0x8ca9,0x8ce0,0x0de1,tex,0)
    assert gl.glCheckFramebufferStatus(0x8ca9)==0x8cd5
    gl.glBlitFramebuffer(0,0,W,H,0,0,W,H,0x4000,0x2600)
    assert gl.glGetError()==0
    gl.glBindFramebuffer(0x8d40,resfb) # READ_FRAMEBUFFER
pixels=c.create_string_buffer(W*H*4)
gl.glReadPixels(0,0,W,H,0x1908,0x1401,pixels)
assert gl.glGetError()==0 and max(pixels.raw)>0
def chunk(k,b):return struct.pack('!I',len(b))+k+b+struct.pack('!I',zlib.crc32(k+b))
raw=b''.join(b'\0'+pixels[y*W*4:(y+1)*W*4] for y in reversed(range(H)))
(D/sys.argv[2]).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!IIBBBBB',W,H,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(raw,6))+chunk(b'IEND',b''))
