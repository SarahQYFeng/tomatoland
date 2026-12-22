# 迁移验收证据

对照基准：`migration-baseline/VERSION.txt` 中的 `87fd9e188b4a50006d0acfd9ee1635855d9b804a`。  
预览环境：`python3 -m http.server 8081 --directory dist`。  
线上站点未切换。

## 内容对照

`python3 migration-baseline/tools/compare_inventories.py` 在最终构建后重跑。比较忽略页头和回首页按钮，按混合清单逐项核对类型、原文或资源、链接和顺序。

| 作品页 | 原始项数 | 生成项数 | 首个差异 | 结果 |
| --- | ---: | ---: | --- | --- |
| gaia | 33 | 33 | 无 | 通过 |
| starlight | 40 | 40 | 无 | 通过 |
| 1meter | 13 | 13 | 无 | 通过 |
| knoll | 26 | 26 | 无 | 通过 |
| pyiff | 24 | 24 | 无 | 通过 |
| allcaps | 38 | 38 | 无 | 通过 |
| pingyao | 13 | 13 | 无 | 通过 |
| Ignorant | 19 | 19 | 无 | 通过 |
| vocalGroups | 22 | 22 | 无 | 通过 |
| CD | 14 | 14 | 无 | 通过 |
| interview | 16 | 16 | 无 | 通过 |
| greentopia | 17 | 17 | 无 | 通过 |
| Merry | 12 | 12 | 无 | 通过 |
| dinamo | 17 | 17 | 无 | 通过 |

完整结果见 `migration-baseline/inventories/compare-after-migration.json`。

首页 17 张卡片、归档 24 张可见卡片的顺序、链接、封面和预览媒体与 `migration-baseline/cards/` 一致。归档注释中的 `v.1 Open Call Poster` 仍未展示。首页没有新增 1meter 入口。

为通过 Astro 编译，对原 HTML 做了不影响阅读顺序的修补：starlight 补上缺失的 `</p>`，Ignorant 按浏览器修复后的段落结构闭合标签，about 去掉注释块后多余的 `</div>`。about 中 United Design Lab 链接的多余引号仍保留，构建输出写成 `underline;" "`。

## 网址与发布文件

以下地址在预览环境返回 200：`/`、`/index.html`、`/archive.html`、`/about.html`，以及 14 个作品的 `/works/<目录>/` 和 `/works/<目录>/index.html`。  
`/works/gaia.html` 返回 404，作品页保持原来的目录网址。  
`dist/CNAME` 为 `sarahqyfeng.com`，`dist/.nojekyll` 存在。  
本地唯一缺失的作品媒体仍是原来就没有的 `works/1meter/knollLightbox.png`。

本机 macOS 文件系统不区分大小写，因此 `/works/ignorant/index.html` 在本地预览也会打开。正式托管若区分大小写，必须继续使用 `Ignorant`、`CD`、`Merry` 这些原目录名。该项在大小写敏感服务器上尚未实测。

## 视觉与交互

17 页在 1440 和 390 宽度下的迁移前截图位于：

- `migration-baseline/screenshots/desktop-1440/`
- `migration-baseline/screenshots/mobile-390/`

结构迁移后截图位于 `migration-baseline/screenshots/after-structure/`。  
加载策略应用后截图位于 `migration-baseline/screenshots/after-loading/`。  
布局断点两侧截图位于 `migration-baseline/screenshots/after-loading/bp-767/`、`bp-769/`、`bp-1023/`、`bp-1025/`。

动态效果以操作记录代替录屏：

- 首页、归档、关于、gaia、starlight、1meter、Ignorant、Merry 可直接打开；打字遮罩退出后首屏内容可见。
- 首页 Archive、作品页标题回到首页、浏览器返回，均可完成跨页跳转。
- gaia 刷新后仍显示 Falling Gaia 标题图和信息块。
- 归档页可见卡片数为 24，隐藏注释卡片未出现。
- 关于页 Matter.js 已加载，简介和外链仍在。
- starlight 首个视频保留控制条并静音自动播放；后续视频使用 `data-src`，进入附近视口后再赋 `src`。
- 1meter 翻页书在原 `80vh` 区域内加载，可看到 FlipHTML5 页面和 `1/140`。裂图 `knollLightbox.png` 与原站相同。
- 首页首屏预览视频在接近视口后写入 `src`，未就绪前继续显示封面。

未提供整页操作录屏。其余作品页以构建清单和截图核对为主，最终构建后没有逐页重做点击验收。

## 性能对照

条件与第一阶段相同：Chrome 无头、1440×900、冷缓存、本地静态服务、打开后 5 秒不滚动。每页 3 次，下表为中位数。

| 页面 | 遮罩消失 ms 前 / 后 | LCP 前 / 后 | CLS 前 / 后 | 媒体请求 前 / 后 | 媒体传输字节 前 / 后 |
| --- | --- | --- | --- | --- | --- |
| 首页 | 760 / 757 | 564 / 512 | ~0 / ~0 | 40 / 16 | 310311127 / 67015189 |
| 归档 | 722 / 668 | 348 / 300 | ~0 / ~0 | 28 / 21 | 208586825 / 143921150 |
| gaia | 923 / 563 | 1248 / 1236 | ~0 / ~0 | 32 / 17 | 48613588 / 9997641 |
| starlight | 833 / 578 | 1264 / 1252 | ~0 / ~0 | 32 / 15 | 110037282 / 12455757 |
| 1meter | 617 / 370 | 268 / 204 | 0.1925 / 0.1925 | 68 / 68 | 29331716 / 29331716 |

迁移后各次测量里，遮罩透明度均为 0，首屏内容均为可见。首页和 starlight 的屏外视频初始传输量下降。1meter 的 CLS 与原站相同，来自原页缺失图片和翻页书区域，没有用隐藏或重排内容去改这个数字。

原始明细：`migration-baseline/performance/`。  
迁移后明细：`migration-baseline/performance/after/`。

故意拖慢 starlight 屏外视频时，遮罩仍可退出。用户手动暂停后再滚出、滚回，视频保持暂停。这两项在加载策略阶段测过，最终构建后没有重跑同一套延迟脚本。

## 仍存在的问题

原站问题见 `migration-baseline/KNOWN_ISSUES.md`，迁移时按原样保留。

本次新增或保留的实现差异：

- 作品页脚本改为共用 `work-media.js`。CD 和 dinamo 原本没有点击开声；这两页本身没有 `.myVideo`，因此页面上看不到这项差异。
- 根目录原来的 `index.html`、`archive.html`、`about.html` 和 `works/*/index.html` 仍保留，作为迁移前对照。当前构建发布目录是 `dist/`。
- 未上线，也未改 GitHub Pages 发布源。
