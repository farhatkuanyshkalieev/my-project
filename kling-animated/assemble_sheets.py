import os
from PIL import Image
W="/tmp/claude-0/s/509403925299/work"; OUT="/home/user/my-project/kling-animated"
os.makedirs(f"{OUT}/views",exist_ok=True)
bg=(236,236,236); S=2
names=["front","three_quarter","side","back"]
bs=[Image.open(f"{W}/o_b{i}.png").resize((448*S,1024*S),Image.LANCZOS) for i in range(4)]
for n,b in zip(names,bs): b.save(f"{OUT}/views/body_{n}.png")
t=Image.new("RGB",(448*S*4,1024*S),bg); [t.paste(b,(i*448*S,0)) for i,b in enumerate(bs)]; t.save(f"{OUT}/turnaround.png")
bs[0].save(f"{OUT}/hero_front.png")
fn={"00":"3q_left","01":"front","02":"3q_right","10":"profile_left","11":"closeup","12":"profile_right"}
g=24; fw,fh=512*S//2*3//2,680*S//2*3//2   # 768x1020
grid=Image.new("RGB",(3*fw+4*g,2*fh+3*g),(250,250,250))
for k,n in fn.items():
    im=Image.open(f"{W}/o_f{k}.png").resize((fw,fh),Image.LANCZOS); im.save(f"{OUT}/views/face_{n}.png")
    r,c=int(k[0]),int(k[1]); grid.paste(im,(g+c*(fw+g),g+r*(fh+g)))
grid.save(f"{OUT}/face_sheet.png"); print("ok")
