# Deterministic opaque PNG; original artwork, no external image dependencies.
import math,struct,zlib,sys
N=1024
bg=(255,241,210)
data=bytearray(bytes(bg)*(N*N))
def rect(x0,y0,x1,y1,color):
    x0,y0,x1,y1=[int(a*N/192) for a in (x0,y0,x1,y1)]
    for y in range(max(0,y0),min(N,y1)):
        a=max(0,x0);b=min(N,x1)
        if b>a:data[(y*N+a)*3:(y*N+b)*3]=bytes(color)*(b-a)
def circle(cx,cy,r,color):
    cx,cy,r=[v*N/192 for v in (cx,cy,r)]
    for y in range(max(0,int(cy-r)),min(N,int(cy+r)+1)):
        dx=math.sqrt(max(0,r*r-(y-cy)**2));a=max(0,int(cx-dx));b=min(N,int(cx+dx)+1)
        data[(y*N+a)*3:(y*N+b)*3]=bytes(color)*(b-a)
def polygon(points,color):
    pts=[(x*N/192,y*N/192) for x,y in points]
    for y in range(max(0,int(min(p[1] for p in pts))),min(N,int(max(p[1] for p in pts))+1)):
        xs=[]
        for i,(x0,y0) in enumerate(pts):
            x1,y1=pts[(i+1)%len(pts)]
            if (y0<=y<y1) or (y1<=y<y0):xs.append(x0+(y-y0)*(x1-x0)/(y1-y0))
        xs.sort()
        for i in range(0,len(xs)-1,2):
            a=max(0,int(xs[i]));b=min(N,int(xs[i+1])+1)
            if b>a:data[(y*N+a)*3:(y*N+b)*3]=bytes(color)*(b-a)
circle(96,54,32,(247,197,91))
for angle in (-160,-130,-90,-50,-20):
    a=math.radians(angle)
    for k in range(38,45):
        circle(96+k*math.cos(a),54+k*math.sin(a),1.7,(231,167,72))
circle(85,52,3.2,(90,66,49));circle(107,52,3.2,(90,66,49))
circle(77,60,4,(239,156,130));circle(115,60,4,(239,156,130))
for x in range(89,104):circle(x,60+3.2*math.sin((x-89)/14*math.pi),1.4,(90,66,49))
polygon([(24,92),(42,85),(66,87),(96,100),(126,87),(150,85),(168,92),(168,153),(146,148),(122,151),(96,165),(70,151),(46,148),(24,153)],(105,158,121))
polygon([(33,85),(46,82),(70,87),(96,99),(96,156),(69,143),(45,140),(33,144)],(255,253,241))
polygon([(159,85),(146,82),(122,87),(96,99),(96,156),(123,143),(147,140),(159,144)],(255,248,227))
for x in (46,55,64,73,82,110,119,128,137,146):
    if x<96:y=100+(x-46)*.18
    else:y=100+(146-x)*.18
    rect(x,y,x+7,y+2,(215,197,164));rect(x,y+12,x+7,y+14,(215,197,164))
def chunk(tag,b):return struct.pack('!I',len(b))+tag+b+struct.pack('!I',zlib.crc32(tag+b)&0xffffffff)
raw=b''.join(b'\x00'+data[i*N*3:(i+1)*N*3] for i in range(N))
with open(sys.argv[1],'wb') as f:
    f.write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',N,N,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
