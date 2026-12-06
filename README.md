# zhileng4050-mirror

「支棱网」（zhileng4050.com）的整站静态镜像备份。

## 声明 / Provenance

- 源站：https://www.zhileng4050.com/
- 镜像日期：2026-12-06
- 本仓库为**经站长授权的镜像备份**，授权关系由仓库维护者与站长之间确立并负责。
- 站点全部内容（文案、地图、设计、数据）的**版权归原作者「支棱网」站长所有**，本仓库仅作备份与可访问性镜像之用，不用于任何商业用途。
- 内容如有更新，以源站为准；如对内容的权利有疑虑，请通过源站联系站长，或联系本仓库维护者下架处理。

## 站点技术说明（REA 逆向分析结论）

使用开源逆向工具 [REA（morluto/rea）](https://github.com/morluto/rea) 对镜像做静态分析，结论：

- 纯静态站点，无任何外部依赖：3 个 HTML 页面 + 1 个 CSS + 3 个 JS，合计约 100 KB
- `assets/js/data.js`：路径数据文件（数据驱动渲染）
- `assets/js/map.js`：主页交互地图渲染逻辑
- `assets/js/detail.js`：详情页渲染逻辑
- JS 文件完整解析（0 解析失败），无 `fetch`/`XMLHttpRequest` 网络请求，无框架痕迹
- 首页无外部 CDN 引用，整站自包含，可完全离线运行

## 文件清单

| 文件 | 说明 |
|---|---|
| `index.html` | 主页（交互式路径地图） |
| `detail.html` | 路径详情页（`?id=<路径ID>`） |
| `about.html` | 关于页 |
| `assets/css/style.css` | 样式 |
| `assets/js/data.js` | 路径数据 |
| `assets/js/map.js` | 主页地图渲染逻辑 |
| `assets/js/detail.js` | 详情页渲染逻辑 |

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://127.0.0.1:8000
```

## 部署

GitHub Pages：仓库 Settings → Pages → Deploy from a branch → `main` / `(root)`。
