"""그림 도구 비교 테스트: 같은 설명으로 Draw Things와 mflux가 그린 그림과 걸린 시간을 저장해요.
맥북에서 실행: python3 compare.py drawthings   또는   python3 compare.py mflux"""
import base64, json, subprocess, sys, time, urllib.request
from pathlib import Path

here = Path(__file__).parent
cfg = json.loads((here / "prompts.json").read_text(encoding="utf-8"))
w, h = cfg["size"]
tool = sys.argv[1]
out = here / tool
out.mkdir(exist_ok=True)

for s in cfg["scenes"]:
    prompt = f'{s["prompt"]}, {cfg["style"]}'
    start = time.time()
    if tool == "drawthings":
        # Draw Things 앱 설정에서 'API Server'(HTTP, 포트 7860)를 켜 두어야 해요.
        body = json.dumps({"prompt": prompt, "width": w, "height": h, "steps": 8}).encode()
        req = urllib.request.Request("http://127.0.0.1:7860/sdapi/v1/txt2img", body, {"Content-Type": "application/json"})
        img = json.load(urllib.request.urlopen(req, timeout=600))["images"][0]
        (out / f'{s["id"]}.png').write_bytes(base64.b64decode(img))
    elif tool == "mflux":
        subprocess.run(["mflux-generate", "--model", "schnell", "--steps", "4", "--width", str(w), "--height", str(h),
                        "--prompt", prompt, "--output", str(out / f'{s["id"]}.png')], check=True)
    print(f'{s["id"]}: {time.time() - start:.0f}초')
