import { useEffect, useLayoutEffect, useState } from "react"
import { isTauri } from "@tauri-apps/api/core"
import { getCurrentWindow } from "@tauri-apps/api/window"
import { MorphIcon } from "morphicons/react"
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react"
import { House, Image as ImageIcon, Minus, MousePointer2, PanelLeft, Settings2, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { InteractionShowcase } from "@/components/interaction-showcase"
import { Settings } from "@/pages/Settings"
import { AIkit } from "@/pages/AIkit"
import { Images } from "@/pages/Images"
import { Toaster } from "@/components/ui/toast"
import { panelLeftCloseIcon, panelLeftOpenIcon, squareIcon, squaresSubtractIcon } from "@/lib/morph-icons"
import { updateAppSettings, type AppSettings } from "@/lib/settings-storage"

const appWindow = isTauri() ? getCurrentWindow() : null
const iconSpring = { stiffness: 625, damping: 50 }

const navigationGroups = [
  { label: "工作区", items: [{ label: "首页", icon: House }, { label: "交互", icon: MousePointer2 }] },
  { label: "其他", items: [{ label: "设置", icon: Settings2 }, { label: "图像", icon: ImageIcon }, { label: "AIkit", icon: Sparkles }] },
] as const

type Page = (typeof navigationGroups)[number]["items"][number]["label"]

export default function Home({ initialSettings }: { initialSettings: AppSettings }) {
  const [settingsAtStartup] = useState(initialSettings)
  const [isMaximized, setIsMaximized] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activePage, setActivePage] = useState<Page>("首页")
  const [darkMode, setDarkMode] = useState(initialSettings.darkMode)
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--app-accent", settingsAtStartup.accent)
    document.documentElement.style.setProperty("--font-sans", settingsAtStartup.font === "Geist" ? "'Geist Variable', sans-serif" : settingsAtStartup.font === "Arial" ? "Arial, sans-serif" : "system-ui, sans-serif")
    document.documentElement.style.setProperty("--app-font-scale", String(settingsAtStartup.fontSize / 14))
  }, [settingsAtStartup])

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
    updateAppSettings({ darkMode })
    return () => document.documentElement.classList.remove("dark")
  }, [darkMode])

  const toggleMaximize = async () => {
    if (!appWindow) return
    await appWindow.toggleMaximize()
    setIsMaximized(await appWindow.isMaximized())
  }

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
          <Button type="button" variant="ghost" size="icon" aria-label={isMaximized ? "还原" : "最大化"} title={isMaximized ? "还原" : "最大化"} onClick={() => void toggleMaximize()}><MorphIcon icon={isMaximized ? squaresSubtractIcon : squareIcon} size={15} spring={iconSpring} reducedMotion="user" /></Button>
          <Button type="button" variant="ghost" size="icon" className="window-close" aria-label="关闭" title="关闭" onClick={() => void appWindow?.close()}><X size={17} /></Button>
        </div>
      </header>

      <aside className="app-sidebar" aria-label="侧边栏">
        <nav className="sidebar-nav" aria-label="主导航">
          <LayoutGroup id="sidebar-navigation">
            {navigationGroups.map((group) => (
              <div className="sidebar-group" key={group.label} role="group" aria-label={group.label}>
                {group.label !== "工作区" && <div className="sidebar-heading">{group.label}</div>}
                {group.items.map(({ label, icon: Icon }) => (
                  <button type="button" key={label} className={`sidebar-item${activePage === label ? " sidebar-item-active" : ""}`} aria-current={activePage === label ? "page" : undefined} title={label} onClick={() => setActivePage(label)}>
                    <AnimatePresence initial={false}>
                      {activePage === label && (
                        <motion.div
                          layoutId={`sidebar-focus-${group.label}`}
                          layoutDependency={activePage}
                          className="sidebar-focus"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ layout: { duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: reducedMotion ? 0 : 0.2 } }}
                        />
                      )}
                    </AnimatePresence>
                    <Icon size={17} /><span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </LayoutGroup>
        </nav>
        <Button type="button" variant="ghost" size="icon" className="sidebar-toggle" aria-label={sidebarOpen ? "收起侧边栏" : "展开侧边栏"} title={sidebarOpen ? "收起侧边栏" : "展开侧边栏"} onClick={() => setSidebarOpen((open) => !open)}>
          <MorphIcon icon={sidebarOpen ? panelLeftCloseIcon : panelLeftOpenIcon} size={18} spring={iconSpring} reducedMotion="user" />
        </Button>
      </aside>

      <main className="workspace">
        <section className="workspace-content" aria-label={`${activePage}内容`}>
          <AnimatePresence initial={false}>
            <motion.div
              key={activePage}
              className="workspace-page"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {activePage === "交互" ? <InteractionShowcase /> : activePage === "设置" ? <Settings darkMode={darkMode} setDarkMode={setDarkMode} /> : activePage === "图像" ? <Images /> : activePage === "AIkit" ? <AIkit /> : <>
                <div className="empty-content">
                  <Empty
                    title={activePage === "首页" ? "从这里开始" : activePage}
                    description={activePage === "首页" ? "在这里构建你的桌面应用内容。" : `${activePage}页面暂未添加内容。`}
                  />
                </div>
              </>}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>
    </div>
    <Toaster position="bottom-right" />
    </>
  )
}
