# filebox-mcp

[한국어](#한국어)

An MCP server and command-line tool for **[Filebox](https://kraewon7422.github.io/filebox/)**, a file toolbox that runs in the browser. Your AI (Claude, Cursor, Codex, Gemini CLI, …) can use it to open archives, turn HWP and Office files into PDF, work on PDFs, read scans with OCR, remove personal data, and convert images and video.

**Files stay on your computer.** The server runs the Filebox web app in a headless Chrome or Edge on your own machine. Files go from your disk into that local browser, and the results come back to your disk. Only the app's code is downloaded, from the site above, and the browser keeps it after the first run.

What it does that most tools don't:
- Opens the Korean archive formats **ALZ and EGG**, and fixes broken Korean file names inside ZIPs.
- Converts **HWP and HWPX** to PDF, text, Word or HWPX without Hangul installed.
- **Redaction removes the text** under the black box. Other tools often just draw the box over it.
- OCR tuned for **Korean and English**, including word spacing.

## Requirements

- **Node.js 22.12 or later** (`node -v`).
- **Git**, for the `github:` install below (`git --version`). Not needed for the Claude Desktop extension.
- Chrome or Edge. If neither is installed (servers, containers), a headless Chrome for Testing is downloaded once into `~/.filebox/browsers` (about 100 MB). Slim Linux images also need the libraries Chrome uses: on Debian or Ubuntu, `npx -y @puppeteer/browsers install chrome-headless-shell@stable --install-deps` installs them (as root).
- Internet for the first use of each engine. Engines are downloaded once and kept in `~/.filebox`. Office conversion and OCR are the largest.

## Install

### Claude Desktop (one click)

Download `filebox-mcp.mcpb` from the [latest release](https://github.com/kraewon7422/filebox-mcp/releases/latest) and open it, or drag it onto Claude Desktop's **Settings → Extensions** page.

### Claude Code

```sh
claude mcp add filebox -s user -- npx -y github:kraewon7422/filebox-mcp
```

On Windows (not WSL), wrap `npx` in `cmd /c`:

```sh
claude mcp add filebox -s user -- cmd /c npx -y github:kraewon7422/filebox-mcp
```

### Any other MCP client (JSON config)

Cursor (`~/.cursor/mcp.json`), Windsurf, Cline, Claude Desktop (`claude_desktop_config.json`) and others:

```json
{
  "mcpServers": {
    "filebox": {
      "command": "npx",
      "args": ["-y", "github:kraewon7422/filebox-mcp"]
    }
  }
}
```

On Windows, use `"command": "cmd"` and `"args": ["/c", "npx", "-y", "github:kraewon7422/filebox-mcp"]`.

VS Code (`.vscode/mcp.json`) uses `servers` in place of `mcpServers` and needs `"type": "stdio"`.

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.filebox]
command = "npx"
args = ["-y", "github:kraewon7422/filebox-mcp"]
startup_timeout_sec = 120
```

Gemini CLI (`~/.gemini/settings.json`) uses the same `mcpServers` block as above.

> The first start takes up to a minute while npx installs the package. If your client gives up, start it once more or install it globally: `npm install -g github:kraewon7422/filebox-mcp`, then use `"command": "filebox-mcp"` with no args.

## Tools for the AI

| Tool | What it does |
|---|---|
| `filebox_tools` | Lists the file tools, or only those that take the given files, with their settings. |
| `filebox_inspect` | What each file really is, judged by its content: type, pages or entries, and warnings (wrong extension, GPS location in a photo, encryption). |
| `filebox_run` | Runs one tool on local files. Results are saved next to the first file, or in `out_dir`. Text results (OCR, HWP → text, subtitles) also come back in the answer. |

Just ask in plain words, for example: *"Turn report.hwp into a PDF"*, *"What's in this .alz? The password is 1234"*, *"OCR this scan and give me the text"*, *"Black out the phone numbers in this PDF"*.

### File tools (49)

| Kind | Tools |
|---|---|
| Archives | `unpack` (ZIP, 7Z, RAR, ALZ, EGG, TAR, GZ, XZ, ISO, CAB and more, with passwords and split parts) · `pack-zip` · `pack-archive` (7Z, TAR.GZ, TAR.XZ) · `repack-utf8` · `fix-ext` |
| Documents | `hwp-to-pdf` · `hwp-to-text` · `hwp-to-word` · `text-to-pdf` · `office-to-pdf` · `word-convert` · `sheet-convert` · `slide-convert` |
| PDF | `pdf-merge` · `pdf-split` · `pdf-organize` · `pdf-compress` · `pdf-gray` · `pdf-numbers` · `pdf-watermark` · `pdf-lock` · `pdf-unlock` · `pdf-repair` · `pdf-to-images` · `pdf-to-text` · `pdf-to-word` · `pdf-tables` · `images-to-pdf` |
| Text and privacy | `ocr` · `redact` |
| Images | `img-convert` · `img-fit` · `img-strip` · `img-stitch` · `img-bg-remove` · `photo-scan` |
| Sound and video | `audio-extract` · `audio-convert` · `video-convert` · `make-gif` · `subs-convert` · `media-trim` · `video-join` · `video-rotate` · `video-crop` · `video-speed` · `video-sound` · `video-frames` · `video-target` |

## Command line

The same package has a `filebox` command:

```sh
npm install -g github:kraewon7422/filebox-mcp

filebox tools                          # all tools and their settings
filebox tools report.hwp               # tools that take this file
filebox info mystery.bin photo.jpg     # what the files really are
filebox hwp-to-pdf report.hwp -o out
filebox unpack data.alz -p 1234 -o out
filebox ocr scan.pdf -s output=txt
filebox img-convert a.png b.heic -s format=webp -s maxSide=1600
```

Options: `-o/--out <folder>`, `-s/--set key=value` (repeatable), `-p/--password`, `--json`, `--lang en|ko`, `-q` (quiet). Run `filebox --help` for all of them.

Without installing: `npx -y -p github:kraewon7422/filebox-mcp filebox tools`.

## Settings (environment variables)

| Variable | Meaning |
|---|---|
| `FILEBOX_BROWSER` | Path to the Chrome or Edge to use. |
| `FILEBOX_DOWNLOAD_BROWSER` | Set to `1` to ignore installed browsers and use the downloaded Chrome for Testing. Chromium installed as a snap (Ubuntu) is skipped anyway, because it can't use the profile folder. |
| `FILEBOX_HOME` | Where the browser profile and downloaded browser are kept (default `~/.filebox`). |
| `FILEBOX_SITE` | Another address of the app, for example your own copy. |
| `FILEBOX_LOCAL` | Folder of a local checkout of [the app](https://github.com/kraewon7422/filebox) (after `npm ci && npm run vendor` there). Nothing is downloaded at all. |
| `FILEBOX_NO_SANDBOX` | Start Chrome without its sandbox. Set automatically when running as root. |
| `FILEBOX_DEBUG` | Show the page's own log and full error traces. |

## Good to know

- Jobs run one at a time. A big video or the first Office conversion can take minutes. Each job has a 30-minute limit.
- Speed is close to native tools for archives, images and PDF compression, and about 3× slower for video. See the [benchmarks](https://github.com/kraewon7422/filebox/blob/main/bench/REPORT.md).
- HWP to PDF keeps all the text, but the page layout can differ from Hangul's own output.
- A second server started at the same time uses a temporary browser profile, so it downloads the engines again.

## Test

```sh
git clone https://github.com/kraewon7422/filebox-mcp && cd filebox-mcp
npm ci
npm test        # runs every part through the real app, about a minute
```

## License

MIT. Filebox's engines (pdf.js, pdf-lib, 7-Zip, LibreOffice, ffmpeg, Tesseract, PaddleOCR and others) are loaded from the app and keep their own licenses. See the app's [THIRD_PARTY_NOTICES.md](https://github.com/kraewon7422/filebox/blob/main/THIRD_PARTY_NOTICES.md).

---

## 한국어

**[파일상자](https://kraewon7422.github.io/filebox/)** 를 AI와 명령어로 쓰는 도구예요. Claude, Cursor, Codex, Gemini CLI 같은 AI에 연결하면 AI가 압축 풀기, 한글(HWP)이나 오피스 파일의 PDF 변환, PDF 작업, 글자 인식(OCR), 개인정보 가리기, 사진과 영상 변환을 할 수 있어요.

**파일은 내 컴퓨터 밖으로 나가지 않아요.** 내 컴퓨터의 크롬이나 엣지를 화면 없이 켜서 파일상자를 돌려요. 인터넷에서 받는 건 앱 코드뿐이고, 처음 한 번 받은 뒤에는 브라우저에 남아요.

### 준비물
- **Node.js 22.12 이상**
- **Git** (`github:` 주소로 설치할 때. Claude Desktop 설치 파일은 필요 없어요)
- 크롬이나 엣지. 둘 다 없으면 처음에 한 번 약 100 MB를 받아요.
- 각 기능을 처음 쓸 때 인터넷이 필요해요. 엔진은 한 번 받으면 `~/.filebox`에 남아요.

### 설치
- **Claude Desktop**: [최신 릴리스](https://github.com/kraewon7422/filebox-mcp/releases/latest)에서 `filebox-mcp.mcpb`를 받아 열면 돼요.
- **Claude Code**: `claude mcp add filebox -s user -- npx -y github:kraewon7422/filebox-mcp`. 윈도우에서는 `npx` 앞에 `cmd /c`를 붙여요.
- **그 밖의 AI**: 위 영어 설명의 JSON 설정을 그대로 붙여 넣으면 돼요.

### 이렇게 말하면 돼요
- "보고서.hwp를 PDF로 바꿔 줘"
- "이 alz 파일 풀어 줘. 암호는 1234야"
- "이 스캔본 글자 읽어서 텍스트로 줘"
- "이 PDF에서 전화번호랑 주민번호 지워 줘"

### 명령어로 쓰기
```sh
npm install -g github:kraewon7422/filebox-mcp
filebox hwp-to-pdf 보고서.hwp -o 결과
filebox unpack 자료.alz -p 1234
filebox tools          # 모든 기능과 설정 보기
```

### 알아 둘 점
- 작업은 한 번에 하나씩 해요. 긴 영상이나 처음 하는 오피스 변환은 몇 분 걸릴 수 있어요.
- 압축, 사진, PDF 줄이기는 일반 프로그램과 속도가 비슷하고, 영상은 약 3배 느려요.
- HWP → PDF는 글자는 모두 옮기지만 쪽 모양은 한글 프로그램과 다를 수 있어요.

라이선스: MIT
