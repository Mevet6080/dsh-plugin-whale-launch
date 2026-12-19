# 鲸鱼启动动画 · Whale launch animation

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/mevet6080/dsh-plugin-whale-launch)

给 DeepSeek Harness 的 Web / Desktop 客户端加一个约三秒的启动动画：界面先被一层主题底色盖住，
官方像素鲸鱼跃水而出，随后"DEEPSEEK HARNESS"字标与进度细线出现，播放结束淡出回到工作区。

![像素鲸鱼](assets/breach-atlas.webp)

![启动动画演示](assets/demo.gif)

## 行为

- **触发**：页面加载时注册到 `shell.overlay`，仅在当前标签页尚未播放时出现；
  桌面端每次启动会重新播放，网页端每个新标签页播放一次。
- **跳过**：按 `Esc` 或点击任意位置立即淡出；界面底部常驻一个 `ESC` 小标签作为提示。
- **兜底**：动画或图集在任何情况下没能开始（例如取不到画布），启动层也会在约 3.5 秒后自动结束，不会一直挡着。
- **填充交替**：第一轮是点阵像素鲸，下一轮是代码字符填充的鲸（与官方首页鲸一致）。
- **减少动态**：系统开启"减少动态效果"（`prefers-reduced-motion`）时完全不播放。
- **主题**：底色固定为不透明的基础中性色（不跟随壁纸/玻璃主题把底色变透明，避免对话界面透出），
  鲸鱼墨色、字标与进度线取自主题 token，浅色/深色主题都适用且会跟随主题切换。
- **层级**：启动层直接挂到 `document.body`，播放期间不会被对话界面、宿主弹窗/提示或壁纸浮层盖住。
- **不再播放**：本标签页播放过一次后写入 `sessionStorage`，同一标签页内刷新不会重播。

## 安装与关闭

### 从 npm 安装（推荐）

```bash
dsh plugin --profile web add dsh-plugin-whale-launch
```

桌面端 profile 可把 `--profile web` 换成 `--profile desktop`；如果之前装过旧版本，请先卸载再安装（插件 id 均为 `whale-launch`）。

### 从 GitHub 安装

在 DSH 里打开 **插件 → 添加插件**，填入仓库地址：

```
https://github.com/Mevet6080/dsh-plugin-whale-launch
```

或使用 CLI：

```bash
dsh plugin --profile web add github:Mevet6080/dsh-plugin-whale-launch
```

桌面端 profile 可把 `--profile web` 换成 `--profile desktop`；也可以下载仓库 ZIP，解压后在 **添加插件** 里直接选择解压后的文件夹。如果之前装过旧版本，请先卸载再安装（插件 id 均为 `whale-launch`）。

### 本地 bundle

由 DSH 的插件管理器安装为本地 bundle（`install_bundle`，或 **插件 → 添加插件** 选择本目录）。
关闭插件即彻底移除动画；重新启用后下一次启动会再播放一轮。

## 分类与兼容

- **分类**：UI & Experience（`interface`）
- **兼容**：DeepSeek Harness Web / Desktop 客户端，Cordis 插件规范；无需额外依赖或构建。
- **权限**：客户端只注册 `shell.overlay` 启动层、读取主题 token 与 `sessionStorage`；不联网、不读写本地文件。
- **许可**：MIT（鲸鱼图集见 `NOTICE.md`）
- **作者**：Mevet6080

## 文件

| 文件 | 作用 |
| --- | --- |
| `cordis.patch.yml` | 插入 `whale-launch` 这一行 |
| `index.js` | Host 半部（空实现，渲染全在浏览器侧） |
| `client.js` | 构建产物：工厂 + 内联的鲸鱼图集 + 启动动画 |
| `client.src.js` | 可读源码，`client.js` 由它替换图集占位符生成 |
| `assets/breach-atlas.webp` | 官方像素鲸图集（MIT，见 `NOTICE.md`） |
| `assets/demo.gif` | 启动动画演示（约 3 秒） |
| `locale/en.json`、`locale/zh.json` | 插件标题与描述 |
| `icon.png` | 插件图标（由图集帧重绘） |

## 许可

本插件代码 MIT，见 `LICENSE`；鲸鱼图集来自 `@deepseek-ai/dsh-client-ui-brand-official`
（MIT，© DeepSeek），来源与许可全文见 `NOTICE.md`。

## 收录授权

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
