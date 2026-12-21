"""Loopback-only writing and publishing helper. Requires Python 3.10+ and Git."""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import threading
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import mimetypes

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "posts.js"
BACKUPS = ROOT / "backups"
SITE = "https://blog.1564750267.workers.dev"
REPO = "https://github.com/qianxingsdoke/blog.git"
TOKEN = secrets.token_urlsafe(32)
LOCK = threading.Lock()
IMAGE = r"assets/uploads/[a-f0-9]{64}\.(?:png|jpg|webp|gif)"
ALLOWED = {"editor.html","editor.js","editor.css","index.html","posts.js","blog.js","style.css","guide.html","README.md"}
LIMIT = 12 * 1024 * 1024


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check(ok, message):
    if not ok:
        raise ValueError(message)


def validate(payload):
    topics, posts = payload["topics"], payload["posts"]
    check(isinstance(topics, dict) and set(topics)=={"rfsoc","ic","ai"}, "专栏数据不完整。")
    check(isinstance(posts, list), "文章列表格式错误。")
    ids = set()
    for p in posts:
        slug = p["id"]
        check(isinstance(slug,str) and len(slug)<=100 and re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*",slug)
              and slug not in ids, "文章链接标识重复或不正确。")
        ids.add(slug)
        check(p["topic"] in topics and dt.date.fromisoformat(p["date"]).isoformat()==p["date"], "请检查日期或专栏。")
        for key in ("title","summary","body"):
            pair = p[key]
            check(isinstance(pair,list) and len(pair)==2,"双语字段缺失。")
            for field in pair:
                lines = field if key=="body" else [field]
                check(isinstance(lines,list) and lines and all(isinstance(s,str) and s.strip() for s in lines),
                      "标题、摘要或正文不能为空。")
        if p.get("source"):
            name, url = p["source"]
            check(isinstance(name,str) and name and urlsplit(url).scheme in ("https","http") and
                  urlsplit(url).hostname, "参考资料地址无效。")
    fmt = lambda value: json.dumps(value,ensure_ascii=False,indent=2)
    return ("const topics = "+fmt(topics)+";\n\nconst posts = "+fmt(posts)+";\n").encode()


def save(payload):
    new = validate(payload)
    old = DATA.read_bytes()
    if new != old:
        BACKUPS.mkdir(exist_ok=True)
        (BACKUPS / dt.datetime.now().strftime("posts-%Y%m%d-%H%M%S-%f.js")).write_bytes(old)
        tmp = DATA.with_suffix(".js.tmp")
        tmp.write_bytes(new)
        tmp.replace(DATA)
    return {"revision":digest(new)}


def upload(data):
    check(data and len(data)<=8*1024*1024,"请选择 8 MB 以内的图片。")
    ext = None
    if data.startswith(b"\x89PNG\r\n\x1a\n"): ext = "png"
    elif data.startswith(b"\xff\xd8\xff"): ext = "jpg"
    elif data.startswith((b"GIF87a",b"GIF89a")): ext = "gif"
    elif data[:4]==b"RIFF" and data[8:12]==b"WEBP": ext = "webp"
    check(ext, "支持 PNG、JPEG、WebP 或 GIF。")
    path = Path("assets/uploads") / (digest(data)+"."+ext)
    dest = ROOT / path
    dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists(): dest.write_bytes(data)
    return {"path":path.as_posix()}


def git_environment(network):
    env = {**os.environ, "GIT_TERMINAL_PROMPT":"0"}
    # Git for Windows does not automatically pick up the Windows Internet proxy.
    # Honor existing Git settings, proxy environment variables and bypass rules.
    if not network or os.name != "nt" or env.get("HTTPS_PROXY") or env.get("ALL_PROXY"):
        return env
    configured = subprocess.run(["git","config","--get-urlmatch","http.proxy",REPO],
                                cwd=ROOT, capture_output=True, timeout=5)
    host = urlsplit(REPO).hostname
    if configured.returncode != 1 or urllib.request.proxy_bypass(host):
        return env
    proxy = urllib.request.getproxies_registry().get("https")
    if proxy and urlsplit(proxy).scheme in ("http","https","socks4","socks5","socks5h"):
        env["HTTPS_PROXY"] = proxy
    return env


def git(*args, timeout=60):
    op = args[0]
    network = op in ("fetch","push","ls-remote")
    stage = {"fetch":"读取 GitHub 分支","push":"推送到 GitHub","add":"准备文件",
             "-c":"创建本地提交"}.get(op,"检查 Git 仓库")
    try:
        env = git_environment(network)
        result = subprocess.run(["git",*args],cwd=ROOT,env=env,
                                capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=timeout)
    except FileNotFoundError as error:
        raise ValueError("未找到 Git，请检查 Git 安装并重启编辑器。") from error
    except subprocess.TimeoutExpired as error:
        raise ValueError(f"{stage}超时。请检查网络和代理后重试，已保存的文章仍在本机。") from error
    if result.returncode:
        reason = result.stderr.lower()
        if any(word in reason for word in ("authentication failed","permission denied","403","could not read username",
                                             "could not read password","repository not found","cannot prompt")):
            tip = "请确认 GitHub 已登录 qianxingsdoke，且账号有仓库写入权限。"
        elif any(word in reason for word in ("non-fast-forward","[rejected]","fetch first")):
            tip = "远端已有新提交，请同步 main 后再试。"
        elif "index.lock" in reason:
            tip = "仓库正被其他 Git 进程占用，请等操作结束再试。"
        elif network and "certificate" in reason:
            tip = "证书校验失败，请检查系统时间和代理设置。"
        elif network:
            tip = "请检查网络、Windows 代理和本机代理程序是否可用，然后重试。"
        else:
            tip = "请查看编辑器启动窗口中的 Git 提示。"
        print(result.stderr,flush=True)
        raise ValueError(f"{stage}失败（Git {result.returncode}）。{tip}")
    return result.stdout.strip()


def publish():
    check(git("branch","--show-current")=="main","当前分支不是 main，已停止。")
    check(git("remote","get-url","--push","origin")==REPO and git("remote","get-url","origin")==REPO,
          "远端与博客仓库不匹配，已停止。")
    check(not git("diff","--cached","--name-only"),"暂存区有其他改动，请先处理后再发布。")
    git("fetch","--quiet","origin","main")
    remote = git("rev-parse","origin/main")
    head = git("rev-parse","HEAD")
    retry = BACKUPS / "pending-commit.txt"
    if head != remote:
        check(retry.exists() and retry.read_text()==head and git("rev-parse","HEAD^")==remote,
              "远端有新提交或本地有其他未推送提交。请先同步仓库，编辑器不会强推。")
        git("push","origin",head+":refs/heads/main")
        retry.unlink(missing_ok=True)
    refs = sorted(set(re.findall(IMAGE,DATA.read_text(encoding="utf-8"))))
    for path in refs:
        file = ROOT/path
        check(file.is_file() and not file.is_symlink() and digest(file.read_bytes()) == file.stem,
              "找不到原始插图，请重新插入图片。")
    # Stage only posts.js and content-addressed images actually referenced by saved posts.
    files = ["posts.js",*refs]
    if git("status","--porcelain","--",*files):
        git("add","--",*files)
        try:
            git("-c","user.name=qianxingsdoke","-c","user.email=qianxingsdoke@users.noreply.github.com",
                "commit","-m","Update blog articles","--only","--",*files)
        except Exception:
            git("restore","--staged","--",*files)
            raise
        head = git("rev-parse","HEAD")
        BACKUPS.mkdir(exist_ok=True)
        retry.write_text(head)
        git("push","origin",head+":refs/heads/main")
        retry.unlink(missing_ok=True)
    return {"commit":head[:8]}


def public_file(path):
    req = urllib.request.Request(SITE + path, headers={
        "User-Agent": "Xiangshi-Blog-Editor/1.0 (+https://github.com/qianxingsdoke/blog)",
        "Accept": "*/*"
    })
    return urllib.request.urlopen(req, timeout=12)


def live():
    with public_file("/posts.js?check="+secrets.token_hex(6)) as response:
        content = response.read(LIMIT+1)
    clean = lambda text: text.replace(b"\r\n",b"\n")
    return {"live":clean(content)==clean(DATA.read_bytes())}


def statistics():
    with public_file("/api/views") as response:
        return json.loads(response.read(1024*1024))


class Editor(BaseHTTPRequestHandler):
    def local(self):
        return self.headers.get("Host")==self.server.address

    def send_data(self, data, mime="application/json; charset=utf-8", status=200):
        if not isinstance(data,bytes): data=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Content-Security-Policy","frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
        self.send_header("Referrer-Policy","no-referrer")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.local(): return self.send_error(403)
        name=urlsplit(self.path).path[1:] or "editor.html"
        if name not in ALLOWED and not name.startswith("assets/"): return self.send_error(404)
        path=(ROOT/name).resolve()
        if not path.is_relative_to(ROOT) or not path.is_file(): return self.send_error(404)
        if name.startswith("assets/") and not path.is_relative_to(ROOT/"assets"): return self.send_error(404)
        data=path.read_bytes()
        if name=="editor.html":
            mark=f'<meta name="local-session" content="{TOKEN}" data-version="{digest(DATA.read_bytes())}">'
            data=data.replace(b"<title>",mark.encode()+b"<title>",1)
        mime={".js":"text/javascript",".css":"text/css",".html":"text/html; charset=utf-8",
              ".woff2":"font/woff2"}.get(path.suffix,mimetypes.guess_type(name)[0] or "application/octet-stream")
        self.send_data(data,mime)

    def do_POST(self):
        if (not self.local() or self.headers.get("Origin")!="http://"+self.server.address
                or not secrets.compare_digest(self.headers.get("X-Session",""),TOKEN)):
            return self.send_error(403)
        try:
            size=int(self.headers["Content-Length"])
            check(0<=size<=LIMIT,"文件过大。")
            raw=self.rfile.read(size)
            if self.path=="/local/check": result=live()
            elif self.path=="/local/stats": result=statistics()
            elif self.path=="/local/image": result=upload(raw)
            else:
                payload=json.loads(raw)
                with LOCK:
                    check(payload["revision"]==digest(DATA.read_bytes()),"磁盘上的文章已改变。请先导出备份，刷新后再操作。")
                    if self.path=="/local/save": result=save(payload)
                    elif self.path=="/local/publish": result=publish()
                    else: return self.send_error(404)
            self.send_data(result)
        except ValueError as error: self.send_data({"error":str(error)},status=400)
        except (KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError) as error:
            print(error,flush=True)
            self.send_data({"error":"操作未完成。请检查网络、文件权限和启动窗口信息。"},status=500)


def serve(port=8765):
    server=ThreadingHTTPServer(("127.0.0.1",port),Editor)
    server.address="127.0.0.1:"+str(server.server_port)
    return server


if __name__=="__main__":
    with serve() as server:
        address="http://"+server.address+"/editor.html"
        print("本地编辑器",address,"  关闭此窗口即停止服务。",flush=True)
        webbrowser.open(address)
        try: server.serve_forever()
        except KeyboardInterrupt: pass
