# 陈向世 · Chen Xiangshi

双击 [index.html](index.html) 即可在浏览器中打开博客。整个站点可离线浏览，文章末尾的外部参考链接需要联网。点击右上角的放大镜或按 Ctrl + K 搜索中英文标题、正文和专栏名。

## 本地编辑与发布

双击 [guide.html](guide.html) 阅读图文排版的操作指南。用 [editor.html](editor.html) 新增、修改、删除和预览文章。应用修改后，导出完整的 `posts.js`，备份并替换项目内的同名文件，再刷新本地博客。编辑器不自动保存到磁盘或发布到公网。

只把 `index.html`、`style.css`、`blog.js`、`posts.js` 和 `assets` 文件夹打包上传。初始的 `publish.zip` 包含三篇示例文章，修改后需要重新打包。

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

在 [index.html](index.html) 中改姓名和简介，在 [blog.js](blog.js) 的 `renderAbout` 中改个人介绍。样式在 [style.css](style.css) 中。

将 `index.html`、`style.css`、`posts.js`、`blog.js` 和整个 `assets` 文件夹按原目录结构上传至静态空间即可发布。无需构建或安装依赖。公开发布前，请先确认示例文字和日期符合你的实际情况。

## 设计素材

参考 [Grok 产品页](https://grok.com/product/grok) 的简洁布局。星球标志为本地 SVG，地球和三张专栏图由内置 imagegen 工具生成并转为 WebP。[素材路径及完整提示词](image-prompts.md) 与站点分开保存，发布时可以省略。
