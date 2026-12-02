# AppShell 架构说明

本文描述模板当前的代码组织和运行边界。新增功能前建议先阅读本页，再参照[功能开发指南](./development-guide.md)。

## 技术栈

| 层 | 技术 | 当前职责 |
| --- | --- | --- |
| 桌面外壳 | Tauri 2、Rust | 创建原生窗口、加载前端、提供桌面能力和打包配置 |
| 前端构建 | Vite 8、TypeScript 6 | 本地开发服务器、路径别名和生产构建 |
| 界面 | React 19 | AppShell 布局、页面和交互状态 |
| 样式 | `src/App.css`、Tailwind CSS 4 | 全局设计令牌、模板布局、组件样式及主题变量 |
| 基础组件 | Base UI、项目内 `src/components/ui` | 可复用控件；样式基于 Tailwind/shadcn 风格约定 |
| 图标与动效 | `lucide-react`、`motion` | 图标、动效和部分复杂展示组件 |

## 启动与渲染链路

```text
src-tauri/src/main.rs
  └─ appshell_lib::run()                Rust/Tauri 入口
       └─ src-tauri/src/lib.rs          注册插件、命令并启动窗口
            └─ tauri.conf.json          加载 Vite 开发地址或 dist 目录
                 └─ index.html
                      └─ src/main.tsx  React 根节点和 StrictMode
                           └─ src/App.tsx 全局 CSS 与应用入口
                                └─ src/pages/Home.tsx 模板主界面
```

开发时 Vite 默认使用 `http://localhost:1420`。Tauri 配置窗口宽高为 800×600，最小 640×420，使用无原生标题栏的自定义标题栏。Vite 配置了 `@` 别名，指向 `src/`；例如 `@/components/ui/button`。

## 目录职责

```text
src/
├─ main.tsx                  React 挂载入口
├─ App.tsx                   应用入口，载入全局样式和首屏
├─ App.css                   设计令牌、主题、窗口框架及页面样式
├─ pages/                    页面级组件；当前有 Home.tsx
├─ components/
│  ├─ ui/                    通用基础组件
│  ├─ app-sidebar.tsx        可组合的 Sidebar 示例
│  ├─ nav-*.tsx              主导航、项目导航、用户菜单示例
│  ├─ team-switcher.tsx      团队切换示例
│  └─ interaction-showcase.tsx 交互组件演示页
├─ hooks/                    通用 React hooks
└─ lib/utils.ts              cn 工具导出
src-tauri/
├─ tauri.conf.json           窗口、构建、打包和安全配置
└─ src/
   ├─ main.rs                Rust 可执行程序入口
   └─ lib.rs                 Tauri Builder、插件和命令注册
```

## 前端运行时的职责

- `App.tsx` 是前端组合入口。当前直接渲染 `Home`，尚未接入路由器或全局状态框架。
- `Home.tsx` 持有侧边栏展开、当前菜单、主题和窗口最大化状态；包含自定义标题栏、导航、工作区，并在“交互”菜单展示交互示例。当前页面切换是本地 `activePage` 字符串判断，不代表已配置多页面路由。
- `InteractionShowcase` 展示 Sheet、Toast、Dialog、Alert Dialog 的使用方式。
- `App.css` 包含 Tailwind/shadcn 主题变量，也包含模板壳和示例页面的专属 CSS。主题变量通过 `html.dark` 切换；模板的自定义区域使用 `.dark-theme` 类。
- `useIsMobile` 提供 768px 断点的视口 hook。Tauri 窗口最小宽度目前是 640px。

## Tauri 与 Web 运行边界

前端以 `isTauri()` 检查是否在桌面容器中。标题栏最小化、最大化、关闭等操作只在 Tauri 环境可用；纯浏览器预览时这些操作不执行。需要调用系统窗口、文件系统或其他桌面能力时，在 Rust 侧实现/注册 Tauri 命令或插件，再从前端调用；避免在普通浏览器路径中无条件访问桌面 API。

当前 `src-tauri/src/lib.rs` 注册了 `greet` 示例命令和 opener 插件。添加新 Rust 命令时，需将函数加入 `tauri::generate_handler![...]`；前端可通过 `@tauri-apps/api/core` 的 `invoke` 调用。打包产物由 `src-tauri/tauri.conf.json` 指定为 `../dist`。

## 样式与主题

- 全局 Tailwind、动画、字体和主题变量在 `src/App.css` 顶部导入/声明。
- 通用颜色、圆角等应优先使用 CSS 变量（例如 `--background`、`--foreground`、`--primary`、`--border`），Tailwind 类可使用对应语义色。
- 模板壳的 `.app-shell`、`.titlebar`、`.app-sidebar`、`.workspace` 等样式也在 `App.css`。添加组件时优先使用局部类名，避免无作用域的全局选择器。
- 当前主题切换由 `Home` 同步切换 `document.documentElement` 上的 `dark` 类，以及壳层 `.dark-theme` 类。扩展主题时应同步处理两套样式依赖，或逐步统一到一个主题入口。

## 当前可复用组件

以下组件位于 `src/components/ui/`。以源文件导出为准；组合控件通常需要从同一个文件导入 Root、Trigger、Content 等部件。

| 文件 | 用途 / 导出概览 |
| --- | --- |
| `button.tsx` | `Button`、`buttonVariants`；支持 `default`、`outline`、`secondary`、`ghost`、`destructive`、`link` 等 variant 和不同尺寸。 |
| `button-group.tsx` | `ButtonGroup`、`ButtonGroupText`、`ButtonGroupSeparator`；将操作按钮分组。 |
| `input.tsx` | `Input`；带基础样式的输入框。 |
| `dialog.tsx` | Dialog 根、触发器、内容、标题、描述、页眉/页脚和关闭部件。 |
| `alert-dialog.tsx` | 确认/危险操作对话框及 Action、Cancel 部件。 |
| `sheet.tsx` | 可从侧边滑出的面板，支持多个方向和配套头部/页脚部件。 |
| `dropdown-menu.tsx` | 菜单、分组、条目、子菜单、复选项、单选项、分隔线和快捷键部件。 |
| `tooltip.tsx` | `TooltipProvider`、`Tooltip`、`TooltipTrigger`、`TooltipContent`。 |
| `collapsible.tsx` | `Collapsible`、`CollapsibleTrigger`、`CollapsibleContent`；折叠面板。 |
| `sidebar.tsx` | Sidebar 布局、上下文、菜单、分组、触发器、Rail 等；用于构造可折叠导航。 |
| `breadcrumb.tsx` | 面包屑导航及列表、链接、当前页、分隔符、折叠部件。 |
| `avatar.tsx` | 头像、图片、Fallback、徽标和头像组。 |
| `separator.tsx` | 水平/垂直分隔线。 |
| `skeleton.tsx` | 加载占位骨架。 |
| `empty.tsx` | 模板空状态 `Empty`，接受必填 `title` 与可选 `description`。 |
| `toast.tsx` | 项目定制通知 API `toast` 和挂载组件 `Toaster`；支持 success/error/warning/info/loading、Promise 和 dismiss。根布局已挂载一个 Toaster。 |
| `sonner.tsx` | 另一套 Sonner Toaster 包装器；使用前确认与 `toast.tsx` 的通知方案不会重复挂载。 |
| `grid-reveal.tsx` | 图片网格揭示动画 `GridReveal`；接受 `src`、`alt`、`progress`、`aspect`、`caption`、时长和完成/错误回调等。 |
| `folder-component.tsx` | 动画文件夹 `Folder`（亦有默认导出 `FolderComponent`）；支持 `black`/`white`/`blue` 颜色和 `sm`/`md`/`lg` 尺寸。 |

模板级示例组件：

- `src/components/interaction-showcase.tsx`：可直接参考的对话框、抽屉、通知组合示例。
- `src/components/app-sidebar.tsx`、`nav-main.tsx`、`nav-projects.tsx`、`nav-user.tsx`、`team-switcher.tsx`：Sidebar 的组合示例和静态示例数据。它们目前并未接入 `Home` 的运行时布局；集成前应替换示例数据，并核对菜单链接和键值。

## 配置入口

- `package.json`：依赖与 `dev`、`build`、`preview`、`tauri` 脚本。
- `vite.config.ts`：React/Tailwind 插件、`@` 别名和 Tauri 开发服务器设置。
- `tsconfig.json`：严格 TypeScript 检查、JSX 转换和路径别名。
- `components.json`：组件生成/别名约定；UI 别名指向 `@/components/ui`。
- `src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`：桌面应用与 Rust 依赖配置。
