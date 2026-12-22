# 维护、发布与恢复

当前线上站点仍按仓库根目录的静态文件发布。Astro 构建结果在 `dist/`。未经项目负责人决定，不要把托管切换到 `dist/`，也不要删除根目录原 HTML。

## 发布目录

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

- 改全站导航：编辑 `src/components/SiteHeader.astro`。
- 改首页卡片顺序、封面、预览或链接：编辑 `src/data/home-cards.json`。不要按日期或文件名重排。
- 改归档卡片：编辑 `src/data/archive-cards.json`。注释掉的旧图和隐藏卡片也记在这份数据里，必须继续保持不展示。
- 改某件作品的正文、图片顺序或独有版式：只编辑 `src/pages/works/<目录>/index.astro`。媒体文件仍放在原来的 `works/<目录>/`。
- 改作品页公共显现、视频暂停恢复：编辑 `site-assets/work-media.js`。
- 改首页预览加载：编辑 `site-assets/home-media.js`。
- 改打字遮罩和转场：编辑 `site-assets/transition.js`。
- 改公共样式：先改根目录原 CSS；迁移后的预览规则在 `site-assets/style.css`。

新增作品时：

1. 把媒体放到新的 `works/<目录>/`，目录名大小写就是最终网址。
2. 新建 `src/pages/works/<目录>/index.astro`，按阅读顺序写正文和媒体。
3. 如需出现在首页或归档，再改对应 JSON。
4. 在 `scripts/prepare-public.mjs` 和 `scripts/fix-work-urls.mjs` 的作品名单中加入该目录。
5. 重新 `npm run build`，并核对该页网址、刷新和清单顺序。

改完后用下面的命令复查 14 个作品页是否仍与迁移清单一致：

```bash
python3 migration-baseline/tools/compare_inventories.py
```

## 恢复旧版本

迁移前完整静态副本在 `migration-baseline/site-copy/`。对应提交记录在 `migration-baseline/VERSION.txt`。

如果以后已经把线上站点切到新构建，又发现异常：

1. 立刻停止继续发布新的 `dist/`。
2. 用 `migration-baseline/site-copy/` 中的根目录 HTML、CSS、JS、`assets/`、`works/`、`CNAME` 和 `.nojekyll` 恢复上一版完整静态站点。
3. 按原来的托管方式重新发布这些文件，不要只恢复 HTML 而漏掉媒体。
4. 复核 `/`、`/index.html`、`/archive.html`、`/about.html` 和 `/works/<目录>/index.html`。
5. 确认原网址恢复后，再单独排查新构建。

根目录现在仍保留迁移前页面，因此在切换托管之前，线上恢复不依赖 `dist/`。`site-copy` 另外保存了当时尚未纳入 Git 的 1meter 素材，恢复时不要丢掉这些文件，也不要把未被页面引用的素材自动加进页面。
