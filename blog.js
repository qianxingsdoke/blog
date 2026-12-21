const $ = selector => document.querySelector(selector);
const header = $("header");
const dialog = $("dialog");
const detail = $("#detail");
const home = $("#home");
const query = $("#query");
const nav = [...document.querySelectorAll("nav a")];
let lang = 0;
let filter = "all";
const t = (cn, en) => lang ? en : cn;
const icon = (name, direction = "") => `<svg aria-hidden="true" class="${direction}"><use href="#${name}"/></svg>`;
const escapeText = str => str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const labels = [...document.querySelectorAll("[data-en]")];
labels.forEach(el => el.dataset.cn = el.textContent);
posts.sort((a,b) => b.date.localeCompare(a.date));
try { lang = Number(localStorage.getItem("blog-language") === "en") } catch {}

function renderLabels() {
  document.documentElement.lang = t("zh-CN", "en");
  labels.forEach(el => el.textContent = t(el.dataset.cn, el.dataset.en));
  $("#language span").textContent = t("EN", "中");
  $("#language").ariaLabel = t("Switch to English", "切换到中文");
  $("#search").ariaLabel = t("搜索文章", "Search articles");
  $("#dismiss").ariaLabel = t("关闭", "Close");
  $("#menu").ariaLabel = t("菜单", "Menu");
  $("#nav").ariaLabel = t("主导航", "Main navigation");
  $("#filters").ariaLabel = t("筛选文章", "Filter articles");
  query.placeholder = t("搜索文章、专栏或关键词", "Search articles, topics or keywords");
  $(".cards").innerHTML = Object.entries(topics).map(([key, topic]) => `
    <a class="card" href="#topic/${key}">
      <img alt="" src="assets/${topic.image}.webp">
      ${icon("diagonal")}
      <h3>${topic.name[lang]}</h3>
      <p>${topic.name[1-lang]}</p>
    </a>`).join("");
}

function renderPosts() {
  for (const card of document.querySelectorAll(".card")) {
    if (card.hash === "#topic/" + filter) card.setAttribute("aria-current", "true");
    else card.removeAttribute("aria-current");
  }
  const all = {all: {short: ["全部", "All"]}, ...topics};
  $("#filters").innerHTML = Object.entries(all).map(([key, topic]) =>
    `<button data-key="${key}" aria-pressed="${filter === key}">${topic.short[lang]}</button>`
  ).join("");
  const visible = posts.filter(p => filter === "all" || p.topic === filter);
  $("#posts").innerHTML = visible.map(post => `
    <a class="post" href="#post/${post.id}">
      <time datetime="${post.date}">${post.date.replaceAll("-", ".")}</time>
      <div><h3>${escapeText(post.title[lang])}</h3><p>${escapeText(post.summary[lang])}</p></div>
      <span class="category">${topics[post.topic].name[lang]}</span>
      ${icon("diagonal")}
    </a>`).join("") || `<p>${t("这个专栏还没有文章。", "No articles in this topic yet.")}</p>`;
}

function renderArticle(post) {
  const body = renderMarkdown(post.body[lang].join("\n\n"));
  const link = post.source && /^https?:\/\//i.test(post.source[1]) ? `<a class="source" href="${escapeText(post.source[1]).replaceAll('"',"&quot;")}" target="_blank" rel="noopener noreferrer">${t("参考资料", "Reference")} · ${escapeText(post.source[0])} ↗</a>` : "";
  detail.innerHTML = `
    <a class="back" href="${filter === "all" ? "#articles" : "#topic/" + filter}">${icon("arrow", "left")}${t("返回文章列表", "Back to articles")}</a>
    <article>
      <h1>${escapeText(post.title[lang])}</h1>
      <div class="meta">
        <a class="category" href="#topic/${post.topic}">${topics[post.topic].name[lang]}</a>
        <time>${post.date}</time>
        <span id="reads" hidden></span>
      </div>
      <div class="prose">${body}</div>${link}
    </article>`;
}

function renderAbout() {
  detail.innerHTML = `
    <a class="back" href="#home">${icon("arrow", "left")}${t("返回首页", "Home")}</a>
    <h1>${t("关于 SignalX", "About SignalX")}</h1>
    <p>${t("在射频系统里，信号藏在噪声中。在数字芯片里，信号的变化要精确到一个时钟周期。这里记录我学习 RFSoC、做数字 IC 验证时遇到的问题，也收录我对 AI 时代的设想。", "In a radio receiver, a signal can hide in noise. In a digital chip, a single clock cycle can make all the difference. I write about learning RFSoC, verifying digital designs and imagining life in the age of AI.")}</p>
    <p>${t("我喜欢从一个具体的问题开始。采样率怎么换算成接口时钟？一段波形里到底发生了几次握手？如果 AI 坐在实验台旁，它能帮我们记住什么？", "I like starting with a specific question. How does a sample rate translate into a clock frequency? How many handshakes happened in a waveform? What might an AI assistant at the lab bench help us remember?")}</p>
    <a class="cta" href="#topics">${t("浏览专栏", "Explore topics")}${icon("arrow")}</a>`;
}

function updateNav() {
  header.classList.toggle("solid", scrollY > 12 || home.hidden);
  let current = "home";
  if (home.hidden) current = location.hash === "#about" ? "about" : "articles";
  else {
    const topicTop = $("#topics").getBoundingClientRect().top;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    if (atEnd && location.hash === "#topics" && topicTop >= 80) current = "topics";
    else if ($("#articles").getBoundingClientRect().top <= 160 || atEnd && scrollY > 0) current = "articles";
    else if (topicTop <= 180) current = "topics";
  }
  for (const a of nav) {
    if (a.hash === "#" + current) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}

let lastPage = "", counts;
function displayCounts(){
  if(!counts) return;
  const total = counts.total.toLocaleString(), today = counts.today.toLocaleString();
  $("#views").hidden = false;
  $("#views").textContent = t(`浏览量  ${total}  ·  今日 ${today}`, `${total} ${counts.total === 1 ? "view" : "views"}  ·  ${today} today`);
  if($("#reads") && counts.page === lastPage){
    $("#reads").hidden = false;
    $("#reads").textContent = t(`${counts.reads} 次阅读`, `${counts.reads} ${counts.reads === 1 ? "view" : "views"}`);
  }
}
async function recordView(page){
  if(location.protocol !== "https:" || document.prerendering) return;
  if(page === lastPage) return displayCounts();
  lastPage = page;
  try {
    const response = await fetch("/api/views", {method:"POST",headers:{"Content-Type":"application/json"},
      body: JSON.stringify({page}), cache:"no-store", credentials:"omit", signal:AbortSignal.timeout(7000)});
    if(!response.ok || lastPage !== page) return;
    const next = await response.json();
    if(next.page === lastPage && Number.isInteger(next.total)){counts=next; displayCounts()}
  } catch { /* Statistics are optional on offline and static mirrors. */ }
}
document.addEventListener("prerenderingchange",()=>route(false),{once:true});
function route(shouldScroll = true) {
  const [section, key] = location.hash.slice(1).split("/");
  const post = section === "post" && posts.find(p => p.id === key);
  const isDetail = Boolean(post || section === "about");
  const wasDetail = home.hidden;
  detail.hidden = !isDetail;
  home.hidden = isDetail;
  if (post) renderArticle(post);
  else if (isDetail) renderAbout();
  else {
    filter = section === "topic" && Object.hasOwn(topics, key) ? key : "all";
    renderPosts();
  }
  const name = t("SignalX · 信号、芯片与 AI", "SignalX · Signals, Silicon & AI");
  document.title = isDetail ? detail.querySelector("h1").textContent + " | " + name : name;
  recordView(post ? "post/"+post.id : isDetail ? "about" : "home");
  if (shouldScroll) {
    if (isDetail) detail.focus({preventScroll:true});
    const target = section === "topics" ? $("#topics") :
      ["articles","topic"].includes(section) ? $("#articles") : null;
    const behavior = isDetail || wasDetail || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    if (target) target.scrollIntoView({behavior});
    else window.scrollTo({top:0, behavior});
  }
  updateNav();
}

function setMenu(open) {
  header.classList.toggle("open", open);
  $("#menu").setAttribute("aria-expanded", open);
  $("#menu use").setAttribute("href", open ? "#cross" : "#lines");
}

function navigate(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  route();
}

function searchPosts() {
  const terms = query.value.trim().toLowerCase().split(/\s+/);
  const matches = posts.filter(p => {
    const text = [...topics[p.topic].name, ...p.title, ...p.summary, ...p.body.flat()].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  $("#results").innerHTML = matches.map(p => `
    <a class="result" href="#post/${p.id}">
      <strong>${escapeText(p.title[lang])}</strong>
      <span>${topics[p.topic].name[lang]}　·　${p.date}</span>
    </a>`).join("") || `<p>${t("未找到相关文章，试试其他关键词。", "No articles found. Try another keyword.")}</p>`;
}

$("#language").onclick = () => {
  lang = 1 - lang;
  try { localStorage.setItem("blog-language", t("zh", "en")) } catch {}
  renderLabels();
  route(false);
};
$("#menu").onclick = () => setMenu(!header.classList.contains("open"));
$("#filters").onclick = e => {
  const key = e.target.closest("button")?.dataset.key;
  if (!key) return;
  navigate(key === "all" ? "#articles" : "#topic/" + key);
  $("#filters [aria-pressed=true]").focus({preventScroll:true});
};
$("#search").onclick = () => {
  setMenu(false);
  query.value = "";
  searchPosts();
  dialog.showModal();
  query.focus();
};
$("#dismiss").onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close() };
query.oninput = searchPosts;
query.onkeydown = e => {
  if (e.key === "Enter" && !e.isComposing) $("#results a")?.click();
};
document.addEventListener("keydown", e => {
  if (e.key === "Escape") setMenu(false);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!dialog.open) $("#search").click();
  }
});
document.addEventListener("click", e => {
  if (!e.target.closest("#menu")) setMenu(false);
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (dialog.open) dialog.close();
  if (a.id === "top" && home.hidden) window.scrollTo({top:0});
  else navigate(a.hash);
});
window.addEventListener("scroll", updateNav, {passive:true});
window.addEventListener("resize", updateNav);
history.scrollRestoration = "manual";
window.addEventListener("popstate", () => {
  if (dialog.open) dialog.close();
  setMenu(false);
  route();
});
function tick() { $(".clock time").textContent = new Date().toISOString().slice(11,19) }
tick();
setInterval(tick, 1000);
$("#year").textContent = new Date().getFullYear();
renderLabels();
route();
