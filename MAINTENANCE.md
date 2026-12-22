# 维护、发布与恢复

当前线上站点仍按 `from_tomatofish` 分支根目录的静态文件发布。`refactor/astro-components` 是独立开发分支，构建结果在 `dist/`。未经项目负责人决定，不要把托管切换到这个开发分支，也不要用开发分支根目录直接替换原发布根目录。

## 旧站恢复

- 迁移基准提交：`87fd9e1`（`from_tomatofish`）
- 第二阶段清理前恢复点：`349b3b4`（`refactor/astro-components`）
- 完整静态副本与截图保存在工作区以外：`/Users/sarahfeng/Desktop/tomatoland-phase2-preserve-20261222/`
- 仓库内仍保留轻量清单和对比工具。重新生成混合清单时，工具会读取本地 `migration-baseline/site-copy/`；若该目录不在当前工作区，则使用上述备份中的副本。

如果以后已经把线上站点切到新构建，又发现异常：

1. 立刻停止继续发布新的 `dist/`。
2. 用备份中的根目录 HTML、CSS、JS、`assets/`、`works/`、`CNAME` 和 `.nojekyll` 恢复上一版完整静态站点，或从 `from_tomatofish` / `87fd9e1` 重新取出。
3. 按原来的托管方式重新发布这些文件，不要只恢复 HTML 而漏掉媒体。
4. 复核 `/`、`/index.html`、`/archive.html`、`/about.html` 和 `/works/<目录>/index.html`。
5. 确认原网址恢复后，再单独排查新构建。

开发分支清理后，根目录不再是完整静态站。`site-copy` 另外保存了当时尚未纳入 Git 的 1meter 素材，恢复时不要丢掉这些文件，也不要把未被页面引用的素材自动加进页面。

## 新分支构建

执行：

```bash
npm install
npm run build
```

`dist/` 是待发布的完整静态站点，包含：

- `/index.html`、`/archive.html`、`/about.html`
- `/works/<原目录名>/index.html`
- 原媒体路径、`CNAME`、`.nojekyll`
- 首页所需的 `node_modules/gsap/dist/` 脚本副本

本地预览：

```bash
python3 -m http.server 8081 --directory dist
```

然后打开 `http://127.0.0.1:8081/`。作品短链接继续使用 `/works/gaia/` 这种目录地址。

`public/` 由 `scripts/prepare-public.mjs` 生成，媒体以链接方式指向原来的 `assets/` 和 `works/`，避免再复制一份大文件。不要手改 `public/` 或 `dist/`，下次构建会覆盖。

## 日常维护

- 改全站导航、转场遮罩和文档外壳：编辑 `src/layouts/BaseLayout.astro` 与 `src/components/SiteHeader.astro`。
- 改作品页容器、页尾和返回按钮：编辑 `src/layouts/ProjectLayout.astro` 与 `src/components/WorkChrome.astro`。
- 改首页卡片顺序、封面、预览或链接：编辑 `src/data/home-cards.json`。不要按日期或文件名重排。
- 改归档卡片：编辑 `src/data/archive-cards.json`。注释掉的旧图和隐藏卡片也记在这份数据里，必须继续保持不展示。
- 改某件作品的正文、图片顺序或独有版式：只编辑 `src/pages/works/<目录>/index.astro`。媒体文件仍放在原来的 `works/<目录>/`。
- 改作品页公共显现、视频暂停恢复：编辑 `src/scripts/work-media.js`。
- 改首页预览加载：编辑 `src/scripts/home-media.js`。
- 改首页交互：编辑 `src/scripts/script.js`。
- 改归档交互：编辑 `src/scripts/archive.js`。
- 改关于页物理效果：编辑 `src/scripts/about.js`。
- 改打字遮罩和转场：编辑 `src/scripts/transition.js`。
- 改首页样式：编辑 `site-assets/style.css`。
- 改作品公共样式和已记录的页面差异：编辑 `site-assets/work.css`。
- 改归档样式：编辑 `site-assets/archive.css`。
- 改关于页样式：编辑 `site-assets/about.css`。

作品页差异目前通过 `ProjectLayout` 传入：

- `titleWeight="regular"`：标题字重 450，用于 1meter、knoll、pingyao、allcaps、dinamo
- `stackMobile`：窄屏时信息块改为纵排，用于 starlight、1meter、knoll、pingyao、allcaps、dinamo
- `pageClass="work-1meter"`：翻页书尺寸
- `pageClass="work-cd"`：图片显现过渡 0.2 秒
- `pageClass="work-pyiff"`：描述定位和视频光标
- `pageClass="work-dinamo"`：说明区在 1280 和 768 像素附近的隐藏规则

新增作品时：

1. 把媒体放到新的 `works/<目录>/`，目录名大小写就是最终网址。
2. 新建 `src/pages/works/<目录>/index.astro`，使用 `ProjectLayout`，按阅读顺序写正文和媒体。
3. 如需出现在首页或归档，再改对应 JSON。
4. 构建会从 `src/pages/works/` 自动发现页面，不必再维护单独名单。没有首页入口的作品也要保留页面，例如 1meter。
5. 重新 `npm run build`，并核对该页网址、刷新和清单顺序。

改完后用下面的命令复查 14 个作品页是否仍与迁移清单一致：

```bash
python3 migration-baseline/tools/compare_inventories.py
```

`scripts/legacy/migrate-work-pages.mjs` 是一次性迁移工具，默认拒绝覆盖当前 Astro 正文。日常维护不要运行它。
