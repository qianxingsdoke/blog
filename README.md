# SignalX · 信号、芯片与 AI

双击 [index.html](index.html) 即可在浏览器中打开博客。整个站点可离线浏览，文章末尾的外部参考链接需要联网。点击右上角的放大镜或按 Ctrl + K 搜索中英文标题、正文和专栏名。

## 本地编辑与发布

双击 [start-editor.cmd](start-editor.cmd) 启动本机编辑器，需要 Python 3.10+、Git 和原始仓库。详见 [使用说明](guide.html)。仅打开 [editor.html](editor.html) 时可离线编辑并导出备份。

1. 写文章，按 Ctrl + S 写入 `posts.js`，旧版自动备份到 `backups/`。
2. 打开本地预览，确认全部已保存文章可以公开后，点「推送 GitHub」。
3. 等待 Cloudflare Workers 部署完成，编辑器会比对公网文章文件。前往 [博客](https://blog.signalxspace.workers.dev/) 核对排版。

插图保存在 `assets/uploads/`。发布工具只提交文章数据及引用的插图。正文使用 [markdown-it](assets/vendor/markdown/LICENSE)、[KaTeX](assets/vendor/katex/LICENSE) 和 [Highlight.js](assets/vendor/highlight/LICENSE) 在本地和线上共用同一份渲染代码。

## 手动编辑文章数据（可选）

[posts.js](posts.js) 里有三个双语示例，文章、日期和关于页文字均可改写。用文本编辑器打开文件，把下面一段复制到 `const posts = [` 的下一行，改完保存为 UTF-8，刷新页面即可。文章按日期从新到旧排列。

```js
  {
    id: "my-first-note",
    topic: "rfsoc",
    date: "2026-12-19",
    title: ["中文标题", "English title"],
    summary: ["一两句话概括文章。", "A short summary."],
    body: [
      ["第一段。", "## 小标题", "第二段。"],
      ["First paragraph.", "## Heading", "Second paragraph."]
    ]
  },
```

- `id` 用不重复的英文、数字和连字符。它构成文章链接的一部分，发布后请保持不变。
- `topic` 选 `rfsoc`、`ic` 或 `ai`，分别对应 RFSoC 学习、数字 IC 验证和 AI 时代设想。
- 标题、摘要和正文均按中文在前、英文在后的顺序填写。只写中文时，可先将相同内容放在两个位置。
- 正文每段用一对英文双引号包住，段落之间用英文逗号分隔。段首加 `## ` 表示小标题，段首留四个半角空格表示代码或公式。
- 删除示例时，保留 `const posts = [` 和结尾的 `];`。即使暂时没有文章，三个专栏也会保留。

## 修改首页与发布

在 [index.html](index.html) 中改站名和简介，在 [blog.js](blog.js) 的 `renderAbout` 中改关于页。样式在 [style.css](style.css) 中。

Workers 通过 `wrangler.jsonc` 配置，用 `.assetsignore` 排除本地工具。静态部分可离线使用。线上 `/api/views` 使用 SQLite Durable Object 保存累计和北京时间当日浏览次数，GET 返回公开汇总，POST 由阅读页面触发。删除旧版部署包或直接上传 ZIP 均不能代替 Workers 自动部署。

## 设计素材

参考 [Grok 产品页](https://grok.com/product/grok) 的简洁布局。星球标志为本地 SVG，地球和三张专栏图由内置 imagegen 工具生成并转为 WebP。[素材路径及完整提示词](image-prompts.md) 与站点分开保存，发布时可以省略。
