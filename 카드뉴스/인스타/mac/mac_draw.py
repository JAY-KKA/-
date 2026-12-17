"""맥북에서 2분마다 자동으로 실행돼요 (launchd).
점심 시간(11:25~13:30, 한국 시간)에 GitHub의 claude/cardnews-daily 브랜치에
오늘 카드뉴스 글(카드뉴스/인스타/매일/<날짜>/cards.json)이 올라오면,
카드마다 pic.scene(그림 설명)으로 Draw Things 그림을 그려서 같은 폴더에 02.jpg 처럼 올려요.
"""
import base64, datetime, json, os, subprocess, time, urllib.request
from pathlib import Path

HOME = Path.home()
WORK = HOME / "cardnews" / "repo"          # 이 스크립트 전용 저장소 복사본 (평소 쓰는 폴더는 건드리지 않아요)
STATE = HOME / "cardnews" / "done"
LOG = HOME / "Library" / "Logs" / "cardnews.log"
BRANCH = "claude/cardnews-daily"
API = "http://127.0.0.1:7860"
STYLE = ("warm hand-drawn children's picture book illustration, colored pencil and crayon texture, "
         "soft cream background, clean dark outlines, small gold doodle stars, cozy friendly mood, "
         "soft glowing light-blue accents, no text, no letters, no words, no numbers, no signs")


def log(msg):
    LOG.parent.mkdir(parents=True, exist_ok=True)
    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M:%S} {msg}\n")


def git(*args):
    return subprocess.run(["git", "-C", str(WORK), *args], check=True, capture_output=True, text=True).stdout


def api_ok():
    try:
        return urllib.request.urlopen(API + "/", timeout=3).status == 200
    except Exception:
        return False


def main():
    kst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
    test_day = os.environ.get("CARDNEWS_DAY")  # 시험용: 이 날짜로 시간과 상관없이 실행
    if not test_day and not (datetime.time(11, 25) <= kst.time() <= datetime.time(13, 30)):
        return
    day = test_day or kst.strftime("%Y-%m-%d")
    done = STATE / day
    if done.exists():
        return
    rel = f"카드뉴스/인스타/매일/{day}"

    git("fetch", "-q", "origin", f"+refs/heads/{BRANCH}:refs/remotes/origin/{BRANCH}")
    try:
        cards = json.loads(git("show", f"origin/{BRANCH}:{rel}/cards.json"))
    except subprocess.CalledProcessError:
        return  # 오늘 글이 아직 안 올라왔어요. 2분 뒤 다시 봐요.

    if not api_ok():
        subprocess.run(["open", "-a", "Draw Things"])
        for _ in range(12):
            time.sleep(5)
            if api_ok():
                break
        else:
            log("Draw Things API가 응답하지 않아요. 앱 설정에서 API Server를 켜 주세요.")
            return

    git("checkout", "-q", "-B", BRANCH, f"origin/{BRANCH}")
    out = WORK / rel
    made = 0
    for i, c in enumerate(cards["cards"]):
        scene = (c.get("pic") or {}).get("scene")
        if not scene:
            continue
        name = f"{i + 1:02d}"
        png = out / f"{name}.png"
        start = time.time()
        body = json.dumps({"prompt": f"{scene}, {STYLE}", "width": 1280, "height": 640, "steps": 8}).encode()
        req = urllib.request.Request(API + "/sdapi/v1/txt2img", body, {"Content-Type": "application/json"})
        img = json.load(urllib.request.urlopen(req, timeout=600))["images"][0]
        png.write_bytes(base64.b64decode(img))
        # 올리기 가볍게 JPEG(가로 1080)로 바꿔요
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "75", "-Z", "1080",
                        str(png), "--out", str(out / f"{name}.jpg")], check=True, capture_output=True)
        png.unlink()
        made += 1
        log(f"{day} {name}번 그림 {time.time() - start:.0f}초")

    git("add", rel)
    git("commit", "-q", "-m", f"카드뉴스 그림 {day} ({made}장, Draw Things)")
    git("push", "-q", "origin", f"HEAD:{BRANCH}")
    STATE.mkdir(parents=True, exist_ok=True)
    done.touch()
    log(f"{day} 그림 {made}장 올림")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        log(f"오류: {e!r}")
