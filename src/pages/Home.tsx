import { useEffect, useState } from "react"
import { isTauri } from "@tauri-apps/api/core"
import { getCurrentWindow } from "@tauri-apps/api/window"
import { Construction, House, Minus, Moon, MousePointer2, PanelLeft, PanelLeftClose, PanelLeftOpen, Settings2, Square, SquaresSubtract, Sun, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { InteractionShowcase } from "@/components/interaction-showcase"
import { Toaster } from "@/components/ui/sonner"

const appWindow = isTauri() ? getCurrentWindow() : null

export default function Home() {
  const [isMaximized, setIsMaximized] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activePage, setActivePage] = useState("首页")
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    if (!appWindow) return

    let mounted = true
    const syncMaximized = () => {
      void appWindow.isMaximized().then((value) => {
        if (mounted) setIsMaximized(value)
      })
    }

    syncMaximized()
    window.addEventListener("resize", syncMaximized)
    return () => {
      mounted = false
      window.removeEventListener("resize", syncMaximized)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode)
    return () => document.documentElement.classList.remove("dark")
  }, [darkMode])

  const toggleMaximize = async () => {
    if (!appWindow) return
    await appWindow.toggleMaximize()
    setIsMaximized(await appWindow.isMaximized())
  }

  const navigation = [
    { label: "首页", icon: House },
    { label: "交互", icon: MousePointer2 },
    { label: "设置", icon: Settings2 },
    { label: "待开发", icon: Construction },
  ]

  return (
    <>
    <div className={`app-shell${sidebarOpen ? "" : " sidebar-collapsed"}${darkMode ? " dark-theme" : ""}`}>
      <header className="titlebar">
        <div className="titlebar-drag" data-tauri-drag-region>
          <span className="brand-mark" aria-hidden="true" data-tauri-drag-region><PanelLeft size={17} strokeWidth={2} /></span>
          <span className="brand-name" data-tauri-drag-region>AppShell</span>
        </div>
        <div className="window-controls" aria-label="窗口管理">
          <Button type="button" variant="ghost" size="icon" aria-label="最小化" title="最小化" onClick={() => void appWindow?.minimize()}><Minus size={16} /></Button>
          <Button type="button" variant="ghost" size="icon" aria-label={isMaximized ? "还原" : "最大化"} title={isMaximized ? "还原" : "最大化"} onClick={() => void toggleMaximize()}>{isMaximized ? <SquaresSubtract size={15} /> : <Square size={15} />}</Button>
          <Button type="button" variant="ghost" size="icon" className="window-close" aria-label="关闭" title="关闭" onClick={() => void appWindow?.close()}><X size={17} /></Button>
        </div>
      </header>

      <aside className="app-sidebar" aria-label="侧边栏">
        <div className="sidebar-heading">工作区</div>
        <nav className="sidebar-nav" aria-label="主导航">
          {navigation.map(({ label, icon: Icon }) => (
            <button type="button" key={label} className={`sidebar-item${activePage === label ? " sidebar-item-active" : ""}`} aria-current={activePage === label ? "page" : undefined} title={label} onClick={() => setActivePage(label)}>
              <Icon size={17} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <Button type="button" variant="ghost" size="icon" className="sidebar-toggle" aria-label={sidebarOpen ? "收起侧边栏" : "展开侧边栏"} title={sidebarOpen ? "收起侧边栏" : "展开侧边栏"} onClick={() => setSidebarOpen((open) => !open)}>
          <span className="sidebar-toggle-icon" key={sidebarOpen ? "open" : "closed"}>{sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</span>
        </Button>
      </aside>

      <main className="workspace">
        <div className="workspace-toolbar">
          <span className="page-title">{activePage}</span>
        </div>
        <section className="workspace-content" aria-label={`${activePage}内容`}>
          {activePage === "交互" ? <InteractionShowcase /> : <>
          <div className="empty-content">
            <Empty
              title={activePage === "首页" ? "从这里开始" : activePage}
              description={activePage === "首页" ? "在这里构建你的桌面应用内容。" : `${activePage}页面暂未添加内容。`}
            />
          </div>
          {activePage === "设置" && (
            <div className="theme-button-group" role="group" aria-label="主题模式">
              <Button type="button" variant="ghost" className={!darkMode ? "theme-option theme-option-active" : "theme-option"} aria-pressed={!darkMode} onClick={() => setDarkMode(false)}><Sun size={16} />亮色</Button>
              <Button type="button" variant="ghost" className={darkMode ? "theme-option theme-option-active" : "theme-option"} aria-pressed={darkMode} onClick={() => setDarkMode(true)}><Moon size={16} />暗色</Button>
            </div>
          )}
          </>}
        </section>
      </main>
    </div>
    <Toaster theme={darkMode ? "dark" : "light"} position="bottom-right" />
    </>
  )
}
