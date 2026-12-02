# 使用 AppShell 模板开发功能

本文面向第一次进入项目的开发者，说明从添加页面、复用组件，到接入 Tauri 能力的基本流程。项目当前是轻量模板，尚未安装路由库或状态管理库；开发时先沿用现有 React 结构，需要时再引入新依赖。

## 1. 准备与启动

使用 Node.js/npm 和 Rust/Tauri 开发环境。首次进入仓库后安装前端依赖：

```bash
npm install
```

启动方式：

```bash
npm run dev             # 浏览器预览前端
npm run tauri dev       # 启动桌面窗口和前端
npm run build           # TypeScript 检查并构建前端
npm run tauri build     # 生成桌面应用安装包/产物
```

`npm run dev` 使用 Vite；桌面开发服务器端口固定为 1420，端口被占用时 Vite 会报错而不是自动换端口。需要 Tauri 窗口、系统菜单或 Rust 命令的功能，应在 `npm run tauri dev` 下验证。

## 2. 新增一个页面功能

### 第一步：创建页面组件

将页面放到 `src/pages/`，将可在多处复用的业务块放到 `src/components/`。组件用 TypeScript 明确 props；用 `@/` 别名导入项目代码。

```tsx
// src/pages/Reports.tsx
import { useState } from "react"
import { Button } from "@/components/ui/button"

export default function Reports() {
  const [refreshing, setRefreshing] = useState(false)

  return (
    <section className="reports-page">
      <h1>报表</h1>
      <Button onClick={() => setRefreshing(true)} disabled={refreshing}>
        {refreshing ? "刷新中…" : "刷新"}
      </Button>
    </section>
  )
}
```

### 第二步：加入导航

当前导航数据定义在 `src/pages/Home.tsx` 的 `navigation` 数组中。使用对应的 Lucide 图标，在数组中增加菜单项。当前 `activePage` 是字符串状态；点击菜单只切换选中项，并非 URL 路由。

```tsx
const navigation = [
  { label: "首页", icon: House },
  { label: "报表", icon: ChartNoAxesCombined },
]
```

### 第三步：将页面接入工作区

`Home` 当前通过 `activePage` 条件渲染内容。在页面数量不多时，可以增加显式分支并导入页面组件；不要让菜单标签散落在多个不一致的字符串判断中。功能变多或需要 URL、浏览器前进/后退、深链时，再引入 React Router 等路由方案，并将导航改为路由链接。

```tsx
<section className="workspace-content" aria-label={`${activePage}内容`}>
  {activePage === "报表" ? <Reports /> : <Empty title="从这里开始" />}
</section>
```

空状态可使用 `Empty`：

```tsx
import { Empty } from "@/components/ui/empty"

<Empty title="暂无报表" description="创建或导入数据后，报表会显示在这里。" />
```

### 第四步：添加页面样式

在 `src/App.css` 为页面增加具名类，例如 `.reports-page`。优先使用已有语义色变量/基础 UI 组件；暗色模式下检查文字、背景、边框和悬停状态。避免直接改写 `.workspace` 等壳布局样式，除非功能确实需要改变全局布局。

## 3. 选择合适的已有组件

组件代码和示例集中在 `src/components/ui/`，完整目录说明见[架构说明](./architecture.md#当前可复用组件)。常见选择：

| 需求 | 建议组件 |
| --- | --- |
| 普通操作 | `Button`、`ButtonGroup` |
| 短文本输入 | `Input` |
| 单步信息或表单对话框 | `Dialog` |
| 删除、退出等需确认操作 | `AlertDialog` |
| 辅助详情或设置面板 | `Sheet` |
| 更多操作菜单 | `DropdownMenu` |
| 操作结果提示 | `toast`；页面根部已挂载 `Toaster` |
| 无数据/无结果 | `Empty` |
| 等待加载 | `Skeleton` |
| 可折叠内容/侧边导航 | `Collapsible`、`Sidebar` |
| 图片揭示动效/文件夹视觉 | `GridReveal`、`Folder` |

交互控件优先使用受控 Root + Trigger/Content 组合，并提供清晰标题、描述、取消/确认动作。新增通知时使用现有 `@/components/ui/toast`，不要再挂载第二个通知根组件。

```tsx
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"

<Button onClick={() => toast.success("保存成功", { description: "修改已应用。" })}>
  保存
</Button>
```

对 Dialog/Sheet 的完整组合，可参照 `src/components/interaction-showcase.tsx`。Base UI 的触发器在部分用法中采用 `render={<Button />}`，沿用本仓库组件的实际示例和类型定义。

## 4. 接入桌面能力

### 前端调用已有命令

Rust 命令在 `src-tauri/src/lib.rs` 中定义并注册。当前已有 `greet` 示例。前端使用 Tauri v2 的 `invoke`：

```tsx
import { invoke } from "@tauri-apps/api/core"

const message = await invoke<string>("greet", { name: "AppShell" })
```

命令参数名以 Rust 函数参数和 Tauri 的序列化规则为准。涉及耗时操作时在前端展示 loading/error 状态，并处理 Promise 拒绝。

### 新增 Rust 命令

在 `src-tauri/src/lib.rs` 定义 `#[tauri::command]` 函数，再将其加入 `tauri::generate_handler![...]`。如果命令需要插件能力，在 `tauri::Builder` 中注册相应插件，并确认其权限/Capability 配置符合用途。完成后从前端通过 `invoke` 调用。

仅桌面可用的逻辑应考虑浏览器预览分支。窗口 API 的现有模式可参考 `src/pages/Home.tsx`：先用 `isTauri()` 判定运行环境，再调用 `getCurrentWindow()`；浏览器预览下该对象为 `null`。

## 5. 复用 Sidebar 示例

`src/components/app-sidebar.tsx` 组合了 Sidebar、主导航、项目导航、团队切换和用户菜单组件，但它是模板示例，不是 `Home` 现在正在使用的侧栏。准备采用时：

1. 在 `App` 或页面布局中引入 `AppSidebar`，而非同时保留两套侧栏。
2. 将 `app-sidebar.tsx` 内的样例用户、团队、项目和平台数据替换为应用数据。
3. 为导航链接接入实际路由或点击行为；链接目前有示例 URL。
4. 确认 Sidebar Provider/触发器位于正确层级，并按需调整壳布局和窄屏交互。

## 6. 常用开发约定

- TypeScript 配置启用了 `strict`、`noUnusedLocals`、`noUnusedParameters`；清理未使用的导入、变量和参数。
- 使用现有 `Button` 等封装控件，保持焦点状态、禁用状态和交互风格一致。
- 交互状态优先放在最靠近使用处的组件；多个页面共享的数据再提升到共同父组件或引入明确的状态方案。
- 页面级样式使用语义化类名；公共视觉规则才扩展基础组件或 CSS 变量。
- 图标使用 `lucide-react`，保持控件有可访问名称；纯装饰图标标记为 `aria-hidden`。
- 侧栏和标题栏是窗口壳的一部分。更改布局、滚动或最小尺寸时同步检查 Tauri 的窗口设置和 CSS 的 `min-width`/`min-height`。

## 7. 提交前自检

```bash
npm run build
```

按功能范围手动检查：

- 页面入口、菜单选中态、空/加载/错误状态。
- 对话框、抽屉、菜单和通知的打开、关闭、键盘焦点及确认行为。
- 亮色和暗色主题，以及窗口最小尺寸下的布局。
- 浏览器预览和 Tauri 桌面窗口的运行差异。
- 若改了 Rust 命令或 Tauri 配置，在桌面开发模式下实际调用/启动。

## 8. 发布 Windows/Linux 版本

在干净的 Git 工作区和有 `origin` 远程地址的分支上运行发布脚本，并传入不带 `v` 的三段版本号：

PowerShell：

```powershell
.\scripts\release.ps1 1.2.3
```

Bash、Zsh、Git Bash 或其他 POSIX shell：

```sh
sh scripts/release.sh 1.2.3
```

Fish 中也通过 `sh` 调用该 POSIX 脚本：

```fish
sh scripts/release.sh 1.2.3
```

脚本会同步更新 `package.json`、`package-lock.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml` 和 `src-tauri/Cargo.lock`，提交版本变更，再创建 `v1.2.3` 标签并推送当前分支与标签。推送标签后，`.github/workflows/release.yml` 会并行构建 Windows 和 Linux 安装包，并将产物上传到 GitHub Release。Linux 与 Windows 构建均需通过后，Release 中会包含两个平台的安装包。

版本号必须符合 `x.y.z` 格式，标签不能已存在。请确保当前分支已关联到正确的 `origin` 仓库，并且有权限推送分支、标签和 GitHub Release 资产。
