"""카드뉴스 그림 만들기: prompts.json의 장면을 Draw Things로 그리고 걸린 시간을 보여 줘요.
맥북에서 실행: python3 compare.py drawthings
(Draw Things 앱 설정에서 'API Server'(HTTP, 포트 7860)를 켜 두어야 해요.)"""
import base64, json, sys, time, urllib.request
from pathlib import Path

here = Path(__file__).parent
cfg = json.loads((here / "prompts.json").read_text(encoding="utf-8"))
w, h = cfg["size"]
tool = sys.argv[1] if len(sys.argv) > 1 else "drawthings"
if tool != "drawthings":
    sys.exit("지금은 Draw Things만 써요: python3 compare.py drawthings")
out = here / tool
out.mkdir(exist_ok=True)

for s in cfg["scenes"]:
    prompt = f'{s["prompt"]}, {cfg["style"]}'
    start = time.time()
    body = json.dumps({"prompt": prompt, "width": w, "height": h, "steps": 8}).encode()
    req = urllib.request.Request("http://127.0.0.1:7860/sdapi/v1/txt2img", body, {"Content-Type": "application/json"})
    img = json.load(urllib.request.urlopen(req, timeout=600))["images"][0]
    (out / f'{s["id"]}.png').write_bytes(base64.b64decode(img))
    print(f'{s["id"]}: {time.time() - start:.0f}초')
