import sys, time, torch
from PIL import Image
from diffusers import StableDiffusionImg2ImgPipeline, DPMSolverMultistepScheduler
torch.set_num_threads(4)
M="/tmp/claude-0/s/509403925299/scratchpad/models/pixar"
pipe=StableDiffusionImg2ImgPipeline.from_pretrained(M,torch_dtype=torch.float32,safety_checker=None,requires_safety_checker=False)
pipe.scheduler=DPMSolverMultistepScheduler.from_config(pipe.scheduler.config,use_karras_sigmas=True)
POS=("3d pixar disney style cg character, young central asian man, jet black tapered messy hair with fringe, dark brown almond eyes, smooth skin, soft studio light, "
     "chocolate brown knit henley sweater, sage beige sweatpants with black script graphic, dark brown suede sneakers, plain light grey background, masterpiece")
FACE=("3d pixar disney style cg character portrait, young central asian man, jet black tapered messy hair with fringe, dark brown almond eyes, smooth skin, soft studio light, chocolate brown henley, plain light grey background, masterpiece")
NEG="photo, realistic, photorealistic, black sweater, black shoes, brown hair, blonde hair, ginger hair, ugly, deformed, extra limbs, extra fingers, blurry, lowres, text, watermark, bad anatomy, disfigured"
def run(src,dst,w,h,strength,seed=7,steps=28,prompt_extra="",face=False):
    im=Image.open(src).convert("RGB").resize((w,h),Image.LANCZOS)
    g=torch.Generator().manual_seed(seed); t=time.time()
    out=pipe(prompt=prompt_extra+(FACE if face else POS),negative_prompt=NEG,image=im,strength=strength,guidance_scale=7.0,num_inference_steps=steps,generator=g).images[0]
    out.save(dst); print(dst,round(time.time()-t),"s",flush=True)
if __name__=="__main__":
    import json
    for j in json.load(open(sys.argv[1])): run(**j)
