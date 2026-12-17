#!/usr/bin/env python
"""爱丽丝语音服务：edge-tts 合成基础语音，再用 RVC 转成角色音色。

运行环境是 RVC 整合包自带的 runtime（Python 3.9 + torch + RVC 依赖）：
  D:\\RVC\\RVC1006Nvidia\\runtime\\python.exe scripts\\rvc-tts-server.py

可用环境变量覆盖默认值：
  RVC_ROOT / RVC_MODEL / RVC_INDEX / EDGE_VOICE / RVC_F0_KEY / RVC_TTS_PORT
"""

import asyncio
import io
import json
import os
import sys
import tempfile
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

RVC_ROOT = os.environ.get("RVC_ROOT", r"D:\RVC\RVC1006Nvidia")
os.chdir(RVC_ROOT)
sys.path.insert(0, RVC_ROOT)
os.environ.setdefault("weight_root", os.path.join(RVC_ROOT, "assets", "weights"))
os.environ.setdefault("index_root", os.path.join(RVC_ROOT, "logs"))
os.environ.setdefault("outside_index_root", os.path.join(RVC_ROOT, "logs"))
os.environ.setdefault("rmvpe_root", os.path.join(RVC_ROOT, "assets", "rmvpe"))
# 国内直连微软语音服务要 5s 以上，默认走本机代理，直连更快时把 EDGE_PROXY 设为空
# edge-tts 底层 aiohttp 默认 trust_env=False，不读 HTTPS_PROXY 环境变量，代理必须显式传给 Communicate
proxy = os.environ.get("EDGE_PROXY", "http://127.0.0.1:7890") or None

import edge_tts
import soundfile as sf

from configs.config import Config
from infer.modules.vc.modules import VC

MODEL = os.environ.get("RVC_MODEL", "AL1S.pth")
INDEX = os.environ.get(
    "RVC_INDEX",
    os.path.join(RVC_ROOT, "logs", "AL1S", "added_IVF939_Flat_nprobe_1_AL1S_v2.index"),
)
VOICE = os.environ.get("EDGE_VOICE", "zh-CN-XiaoyiNeural")
F0_KEY = int(os.environ.get("RVC_F0_KEY", "6"))
PORT = int(os.environ.get("RVC_TTS_PORT", "9881"))

vc = VC(Config())
lock = threading.Lock()
ready = False


def ensure_model() -> None:
    global ready
    if ready:
        return
    info = vc.get_vc(MODEL)
    if vc.net_g is None:
        raise RuntimeError(f"模型加载失败：{info}")
    ready = True


def edge_audio(text: str, voice: str) -> bytes:
    """只调 edge-tts 合成，返回 mp3 字节（不做 RVC 变声）。
    代理线路经常连不上微软，失败时自动退回直连再试一次。
    """
    async def run(proxy_url) -> bytes:
        buf = bytearray()
        async for chunk in edge_tts.Communicate(text, voice, proxy=proxy_url).stream():
            if chunk["type"] == "audio":
                buf.extend(chunk["data"])
        return bytes(buf)

    routes = [proxy, None] if proxy else [None]
    last_err = None
    for proxy_url in routes:
        try:
            data = asyncio.run(run(proxy_url))
        except Exception as err:  # noqa: BLE001 - 换下一条线路再试
            last_err = err
            print(f"edge-tts 线路 {proxy_url or '直连'} 失败：{err}", flush=True)
            continue
        if data:
            return data
        last_err = RuntimeError("edge-tts 没有返回音频")
    raise last_err


def edge_speech(text: str, voice: str) -> str:
    data = edge_audio(text, voice)
    fd, path = tempfile.mkstemp(suffix=".mp3")
    with os.fdopen(fd, "wb") as fh:
        fh.write(data)
    return path


def convert(text: str, voice: str, f0: int) -> bytes:
    ensure_model()
    path = edge_speech(text, voice)
    try:
        info, audio = vc.vc_single(
            0, path, f0, None, "rmvpe", INDEX, None, 0.75, 3, 0, 0.25, 0.33
        )
    finally:
        os.remove(path)
    if audio is None or audio[1] is None:
        raise RuntimeError(f"RVC 转换失败：{info}")
    sample_rate, samples = audio
    buffer = io.BytesIO()
    sf.write(buffer, samples, sample_rate, format="WAV", subtype="PCM_16")
    return buffer.getvalue()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args) -> None:
        pass

    def send_json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path == "/health":
            self.send_json(200, {"ok": True, "model": MODEL, "voice": VOICE, "ready": ready})
            return
        self.send_json(404, {"error": "not found"})

    def do_POST(self) -> None:
        if self.path != "/tts":
            self.send_json(404, {"error": "not found"})
            return
        length = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            self.send_json(400, {"error": "请求不是 JSON"})
            return

        text = str(body.get("text") or "").strip()[:200]
        if not text:
            self.send_json(400, {"error": "台词为空"})
            return
        voice = str(body.get("voice") or VOICE)
        raw = bool(body.get("raw"))

        try:
            if raw:
                # 通用主题：只要 edge-tts 原声，不做变声，也不加载 RVC 模型
                audio = edge_audio(text, voice)
                content_type = "audio/mpeg"
            else:
                f0 = int(body.get("f0", F0_KEY))
                with lock:
                    audio = convert(text, voice, f0)
                content_type = "audio/wav"
        except Exception as err:  # noqa: BLE001 - 任何失败都回 502，前端会提示
            traceback.print_exc()
            received = getattr(err, "received", None)
            if received:
                print("服务端返回消息:", received, flush=True)
            self.send_json(502, {"error": str(err)})
            return

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(audio)))
        self.end_headers()
        self.wfile.write(audio)


def warmup() -> None:
    """启动时先合成一句，把模型、hubert、rmvpe 都热起来，首次真实请求不用等 5 秒。"""
    try:
        with lock:
            convert("嗯，爱丽丝准备好了。", VOICE, F0_KEY)
        print("预热完成", flush=True)
    except Exception as err:  # noqa: BLE001 - 预热失败不影响服务
        traceback.print_exc()
        print(f"预热失败：{err}", flush=True)


if __name__ == "__main__":
    print(
        f"RVC 语音服务 http://127.0.0.1:{PORT} 模型={MODEL} 音色={VOICE} 代理={proxy}",
        flush=True,
    )
    threading.Thread(target=warmup, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
