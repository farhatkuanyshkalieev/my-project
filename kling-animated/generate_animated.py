import json, time, sys, urllib.request
B="https://api.atlascloud.ai/api/v1"
H={"Authorization":"Bearer dummy","Content-Type":"application/json","User-Agent":"curl/8.5.0"}
BODY="https://atlas-img.oss-accelerate-overseas.aliyuncs.com/images/21682f97-f4cd-4552-95a6-33242fae0218.jpg"
FACE="https://atlas-img.oss-accelerate-overseas.aliyuncs.com/images/dc219212-0c2c-41e5-96ce-05dd2d4f7824.jpg"
STYLE=("high-end 3D animated feature film style, stylized CG character like a modern animated movie, "
 "soft subsurface skin shading, slightly larger expressive eyes but same eye shape, clean stylized hair strands, "
 "soft studio lighting, plain light grey seamless background, no text, no watermark. "
 "Keep the exact identity of this young man: same face shape, same dark brown eyes, same nose and lips, same dark messy "
 "tapered haircut with fringe, same skin tone. Keep the exact outfit: dark chocolate-brown knit henley sweater with three buttons, "
 "loose light sage-beige sweatpants with a large black script graphic down the left leg and a small black logo near the right pocket, "
 "dark brown suede sneakers with cream stripe and cream laces, black bead bracelet on the wrist.")
jobs={
 "turnaround":dict(images=[BODY,FACE],aspect_ratio="16:9",prompt="Turn this person into a 3D animated character turnaround sheet: four full-body views side by side, front, three-quarter, side profile, back, standing neutral A-pose-like relaxed stance, consistent proportions, full body visible head to shoes. "+STYLE),
 "face_sheet":dict(images=[FACE,BODY],aspect_ratio="4:3",prompt="Turn this person into a 3D animated character face reference sheet in a 3x2 grid, matching the photo grid layout: three-quarter left, front, three-quarter right, left profile, front neutral close-up, right profile. Head and shoulders, neutral calm expression. "+STYLE),
 "hero_front":dict(images=[BODY,FACE],aspect_ratio="9:16",prompt="Turn this person into a single 3D animated character, full body, front view, relaxed standing pose, slight friendly expression, centered, full body from head to shoes with margin. "+STYLE),
}
def req(url,payload=None):
    r=urllib.request.Request(url,data=json.dumps(payload).encode() if payload else None,headers=H,method="POST" if payload else "GET")
    return json.load(urllib.request.urlopen(r,timeout=120))
ids={}
for k,j in jobs.items():
    p=dict(model="google/nano-banana-pro/edit",resolution="2k",output_format="png",**j)
    r=req(B+"/model/generateImage",p); ids[k]=r["data"]["id"]; print(k,ids[k],flush=True)
done={}
for _ in range(150):
    for k,i in ids.items():
        if k in done: continue
        d=req(f"{B}/model/prediction/{i}")["data"]; s=d.get("status")
        if s=="completed":
            u=d["outputs"][0]; urllib.request.urlretrieve(u,f"./{k}.png"); done[k]=u; print("done",k,flush=True)
        elif s in("failed","timeout","canceled"): done[k]=None; print("FAIL",k,d.get("error"),flush=True)
    if len(done)==len(ids): break
    time.sleep(4)
