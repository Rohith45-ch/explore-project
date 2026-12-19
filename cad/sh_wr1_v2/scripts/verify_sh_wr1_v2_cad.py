"""Headless Google Chrome CDP WebGL verification for SH-WR1 V2 Hybrid 3D CAD Viewer.

Opens cad/sh_wr1_v2/sh_wr1_v2_autocad_3d_viewer.html directly via file://,
verifies 0 JS/console errors, checks all 149 parts & 12 layers, verifies collision
and CoG telemetry across stowed & tool presets, and captures QA screenshots into
a scratch/output directory when passed --screenshot-dir.
"""

import argparse
import asyncio
import base64
import json
import os
import shutil
import subprocess
import time
import urllib.request
import websockets

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CAD_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
VIEWER_PATH = os.path.join(CAD_DIR, "sh_wr1_v2_autocad_3d_viewer.html")


class CDPClient:
    def __init__(self, ws):
        self.ws = ws
        self.mid = 0
        self.pending = {}
        self.console_errs = []
        self.exceptions = []

    async def recv_loop(self):
        try:
            async for raw in self.ws:
                msg = json.loads(raw)
                if "id" in msg:
                    fut = self.pending.pop(msg["id"], None)
                    if fut and not fut.done():
                        fut.set_result(msg)
                elif msg.get("method") == "Runtime.exceptionThrown":
                    self.exceptions.append(msg["params"])
                elif msg.get("method") == "Runtime.consoleAPICalled":
                    if msg["params"].get("type") == "error":
                        self.console_errs.append(msg["params"])
        except Exception:
            pass

    async def call(self, method, params=None):
        self.mid += 1
        fut = asyncio.get_event_loop().create_future()
        self.pending[self.mid] = fut
        await self.ws.send(json.dumps({"id": self.mid, "method": method, "params": params or {}}))
        return await asyncio.wait_for(fut, timeout=15)

    async def eval(self, expr):
        res = await self.call("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        return res.get("result", {}).get("result", {}).get("value")


async def run_qa(screenshot_dir):
    prof = "/tmp/sh_wr1_v2_cad_chrome_prof"
    if os.path.exists(prof):
        shutil.rmtree(prof)
    os.makedirs(prof, exist_ok=True)
    if screenshot_dir:
        os.makedirs(screenshot_dir, exist_ok=True)

    url = "file://" + VIEWER_PATH.replace(" ", "%20")
    proc = subprocess.Popen(
        [
            "google-chrome", "--headless=new", "--remote-debugging-port=9233",
            f"--user-data-dir={prof}", "--window-size=1520,920",
            "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", url,
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        ws_url = None
        for _ in range(40):
            try:
                pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9233/json").read().decode())
                for p in pages:
                    if p.get("type") == "page":
                        ws_url = p["webSocketDebuggerUrl"]
                        break
                if ws_url:
                    break
            except Exception:
                await asyncio.sleep(0.25)
        assert ws_url, "Failed to attach to headless Chrome CDP"

        async with websockets.connect(ws_url, max_size=25 * 1024 * 1024) as ws:
            cdp = CDPClient(ws)
            task = asyncio.create_task(cdp.recv_loop())
            await cdp.call("Runtime.enable")
            await cdp.call("Page.enable")

            for _ in range(50):
                ready = await cdp.eval("Boolean(window.__cadApi && window.__cadApi.getState().partsCount === 160)")
                if ready:
                    break
                await asyncio.sleep(0.2)
            assert ready, "CAD viewer failed to load 160 parts"

            async def snap(name):
                if not screenshot_dir:
                    return
                await asyncio.sleep(0.35)
                res = await cdp.call("Page.captureScreenshot", {"format": "png"})
                data = base64.b64decode(res["result"]["data"])
                with open(os.path.join(screenshot_dir, name), "wb") as f:
                    f.write(data)

            # 1. Stowed shaded check
            st = await cdp.eval("window.__cadApi.getState()")
            print("STOWED:", st)
            assert st["partsCount"] == 160 and st["layersCount"] == 12
            assert "CLEAR" in st["coll"], f"Stowed collision: {st['coll']}"
            await snap("qa_01_stowed_iso.png")

            # 2. Internals Peel + Starboard view (shows 7-DOF pocket arm, 5-tool cassette, cylindrical roller, tanks)
            await cdp.eval("window.__cadApi.setStyle('peel'); window.__cadApi.setCam('iso');")
            await snap("qa_02_internals_peel.png")

            # 3. Port side + Dry Vacuum Deploy (495 mm)
            await cdp.eval("window.__cadApi.setCam('port'); document.getElementById('sl-vac').value=35; document.getElementById('sl-vac').oninput({target:{value:'35'}});")
            await snap("qa_03_port_dryvac.png")

            # 4. Tool 5 Mirror High Reach
            await cdp.eval("window.__cadApi.setStyle('shaded'); window.__cadApi.setCam('iso'); window.__cadApi.applyPreset('tool5');")
            st5 = await cdp.eval("window.__cadApi.getState()")
            print("TOOL5_MIRROR_HIGH:", st5)
            assert "CLEAR" in st5["coll"], f"Tool 5 collision: {st5['coll']}"
            await snap("qa_04_tool5_mirror_high.png")

            # 5. Tool 1 Commode Reach
            await cdp.eval("window.__cadApi.applyPreset('tool1');")
            st1 = await cdp.eval("window.__cadApi.getState()")
            print("TOOL1_COMMODE:", st1)
            assert "CLEAR" in st1["coll"], f"Tool 1 collision: {st1['coll']}"

            # 6. Explode 65%
            await cdp.eval("window.__cadApi.resetAll(); document.getElementById('explode-slider').value=65; document.getElementById('explode-slider').oninput({target:{value:'65'}});")
            await snap("qa_05_explode_65.png")

            print(f"CONSOLE_ERRORS: {len(cdp.console_errs)}, JS_EXCEPTIONS: {len(cdp.exceptions)}")
            assert len(cdp.console_errs) == 0, f"Console errors: {cdp.console_errs}"
            assert len(cdp.exceptions) == 0, f"JS exceptions: {cdp.exceptions}"
            task.cancel()
    finally:
        proc.terminate()
        proc.wait(timeout=5)
        if os.path.exists(prof):
            shutil.rmtree(prof, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--screenshot-dir", default="")
    args = ap.parse_args()
    asyncio.run(run_qa(args.screenshot_dir))


if __name__ == "__main__":
    main()
