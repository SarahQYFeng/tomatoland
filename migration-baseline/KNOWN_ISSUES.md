# 迁移前已有问题

以下问题在固定基准版本 `87fd9e188b4a50006d0acfd9ee1635855d9b804a` 中已经存在。迁移时按原样保留，不擅自修正。

1. `works/1meter/index.html` 引用 `knollLightbox.png`，该文件不在 `works/1meter/` 中。页面显示裂图和替代文字 “Knoll WRL Concept”。同页还保留了 Knoll 项目的 “Redesigning the Website” 文案。
2. `works/1meter/` 中有多张图片和 `cover.mp4` 未被当前详情页引用。备份已覆盖这些文件，迁移时不自动加入页面。
3. 首页 `index.html` 没有 1meter 入口。归档页也没有该作品卡片。
4. 多处引用 `assets/meta/opengraph.jpg`，仓库中不存在该文件。
5. 首页脚本查找 `#description-area`，但首页 HTML 中该节点已被注释或移除。悬浮描述因此不会显示在描述区；作品说明改由 GSAP 字幕呈现。
6. 归档脚本同样查找 `#description-area`，归档 HTML 中没有该节点。
7. `works/starlight/index.html` 介绍段缺少闭合 `</p>`，后续视频在解析树上会落入前一个 `project-info`。阅读顺序仍按源文件记录。
8. `works/Ignorant/index.html` 有未正确闭合的段落标签：`<p>This work has been featured...Bachelor’s Program page.</a><p>`。
9. `about.html` 中 United Design Lab 链接后有多余引号：`style="text-decoration: underline;""`。
10. `about.html` 页脚注释块后有多余的 `</div>`。
11. 作品页标题图 hover 光标路径写成 `assets/meta/cursor_hover.png`，相对作品目录会失效；页面其余光标使用 `../../assets/meta/...`。
12. 首页通过 `node_modules/gsap/dist/...` 加载 GSAP。当前仓库跟踪了这些文件。
13. 归档页注释中保留了一张未展示卡片：`v.1 Open Call Poster`。
14. 作品页注释中的旧标题、旧描述继续保持未展示。
15. 当前 Git 分支为 `from_tomatofish`，远程为 `https://github.com/SarahQYFeng/tomatoland.git`。工作区另有未提交的 `AGENTS.md` 修改。
