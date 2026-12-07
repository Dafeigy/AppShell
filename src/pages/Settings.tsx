import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { invoke, isTauri } from "@tauri-apps/api/core"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Activity, Check, ChevronDown, CircleHelp, Cpu, Gauge, Wallet } from "lucide-react"
import { BounceSidebar, type BounceSidebarItem } from "@/components/ui/bounce-sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { readAppSettings, updateAppSettings } from "@/lib/settings-storage"

const navItems: BounceSidebarItem[] = [
  { label: "通用" },
  { label: "外观" },
  { label: "其他" },
]

const colorOptions = [
  { name: "珊瑚橙", value: "#e87846" },
  { name: "海盐蓝", value: "#5689d8" },
  { name: "鼠尾草绿", value: "#5c9c7c" },
  { name: "莓果紫", value: "#9272c7" },
  { name: "石墨灰", value: "#596273" },
]

type SettingsProps = { darkMode: boolean; setDarkMode: (dark: boolean) => void }

function SelectSetting({ label, value, options, onChange, ariaLabel }: { label: string; value: string; options: string[]; onChange: (value: string) => void; ariaLabel: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button type="button" variant="outline" className="settings-select-trigger" aria-label={ariaLabel} />}>{label}<ChevronDown size={14} /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="settings-select-menu">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => <DropdownMenuRadioItem key={option} value={option}>{option}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SettingRow({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="setting-row"><div className="setting-row-copy"><div className="setting-row-title">{title}</div><p>{description}</p></div><div className="setting-row-control">{children}</div></div>
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="settings-form-field"><span>{label}</span>{children}</label>
}

export function Settings({ darkMode, setDarkMode }: SettingsProps) {
  const [activeNav, setActiveNav] = useState(0)
  const [font, setFont] = useState(() => readAppSettings().font)
  const [fontSize, setFontSize] = useState(() => readAppSettings().fontSize)
  const [theme, setTheme] = useState(darkMode ? "深色" : "浅色")
  const [accent, setAccent] = useState(() => readAppSettings().accent)
  const [windowOpacity, setWindowOpacity] = useState(() => readAppSettings().windowOpacity)
  const [dialog, setDialog] = useState<"model" | "usage" | null>(null)
  const [provider, setProvider] = useState(() => readAppSettings().modelProvider)
  const [modelName, setModelName] = useState(() => readAppSettings().modelName)
  const [baseUrl, setBaseUrl] = useState(() => readAppSettings().baseUrl)
  const [apiKey, setApiKey] = useState("")
  const [savedModel, setSavedModel] = useState(() => {
    const saved = readAppSettings()
    return saved.modelConfigured ? saved.modelName || "尚未配置" : "尚未配置"
  })
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    updateAppSettings({ windowOpacity })
    if (isTauri()) {
      void invoke("set_window_opacity", { opacity: windowOpacity }).catch((error) => {
        console.error("设置窗口透明度失败：", error)
      })
    }
  }, [windowOpacity])

  useEffect(() => updateAppSettings({ font }), [font])
  useEffect(() => updateAppSettings({ fontSize }), [fontSize])

  useEffect(() => {
    document.documentElement.style.setProperty("--app-accent", accent)
    updateAppSettings({ accent })
  }, [accent])

  useEffect(() => {
    document.documentElement.style.setProperty("--font-sans", font === "Geist" ? "'Geist Variable', sans-serif" : font === "Arial" ? "Arial, sans-serif" : "system-ui, sans-serif")
  }, [font])

  useEffect(() => {
    document.documentElement.style.setProperty("--app-font-scale", String(fontSize / 14))
  }, [fontSize])

  const updateTheme = (next: string) => {
    setTheme(next)
    setDarkMode(next === "深色")
    updateAppSettings({ darkMode: next === "深色" })
  }

  const navigateToGroup = (index: number) => setActiveNav(index)

  return (
    <div className="settings-page" style={{ "--settings-accent": accent } as CSSProperties}>
      <div className="settings-layout">
        <aside className="settings-navigation" aria-label="设置分类">
          <BounceSidebar items={navItems} value={activeNav} onChange={navigateToGroup} dotColor={accent} aria-label="设置导航" />
        </aside>
        <div className="settings-separator-spacer" aria-hidden="true" />
        <Separator orientation="horizontal" className="settings-separator settings-separator-horizontal" />

        <section className="settings-content" aria-label={`${navItems[activeNav].label}设置`}>
          <h1 className="settings-page-title">{navItems[activeNav].label}</h1>
          <AnimatePresence mode="wait" initial={false}>
              <motion.section
                key={activeNav}
                className="settings-section"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
              {activeNav === 0 && <>
                <div className="settings-card">
                <div className="settings-rows">
                  <SettingRow title="字体" description="设置应用界面中使用的字体。">
                    <SelectSetting label={font} value={font} options={["Geist", "系统默认", "Arial"]} onChange={(value) => setFont(value as "Geist" | "系统默认" | "Arial")} ariaLabel="字体" />
                  </SettingRow>
                  <SettingRow title="语言" description="选择应用界面显示语言。">
                    <div className="settings-static-select" aria-hidden="true"><span>简体中文</span><ChevronDown size={14} /></div>
                  </SettingRow>
                  <SettingRow title="字号" description="调整界面文字大小。">
                    <div className="font-size-control font-scale-control"><span className="font-size-small">A</span><input aria-label="字号" type="range" min="12" max="20" step="1" value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))} style={{ "--range-progress": `${((fontSize - 12) / 8) * 100}%` } as CSSProperties} /><span className="font-size-large">A</span></div>
                  </SettingRow>
                </div>
                </div>
              </>}

              {activeNav === 1 && <>
                <div className="settings-card">
                  <div className="settings-rows">
                  <SettingRow title="主题" description="选择应用的明暗外观。">
                    <SelectSetting label={theme} value={theme} options={["浅色", "深色"]} onChange={updateTheme} ariaLabel="主题" />
                  </SettingRow>
                  <SettingRow title="主题色" description="为导航状态与交互反馈选择一种强调色。">
                    <div className="accent-options" role="radiogroup" aria-label="主题色">
                      {colorOptions.map((option) => <button type="button" key={option.value} className="accent-swatch" style={{ "--swatch": option.value } as CSSProperties} aria-label={option.name} aria-checked={accent === option.value} role="radio" title={option.name} onClick={() => setAccent(option.value)}>{accent === option.value && <Check size={14} />}</button>)}
                    </div>
                  </SettingRow>
                  </div>
                </div>
                <div className="settings-card settings-advanced-card">
                  <div className="settings-card-heading">
                    <h2>高级设置</h2>
                    <p>调整窗口显示效果与界面颜色。</p>
                  </div>
                  <div className="settings-rows">
                    <SettingRow title="背景色" description="自定义应用界面的背景颜色。">
                      <div className="settings-color-placeholder" aria-hidden="true"><span className="settings-color-swatch" style={{ "--preview-color": "#F7F6F2" } as CSSProperties} /><code>#F7F6F2</code><ChevronDown size={14} /></div>
                    </SettingRow>
                    <SettingRow title="前景色" description="自定义应用界面的文字与图标颜色。">
                      <div className="settings-color-placeholder" aria-hidden="true"><span className="settings-color-swatch" style={{ "--preview-color": "#343A46" } as CSSProperties} /><code>#343A46</code><ChevronDown size={14} /></div>
                    </SettingRow>
                    <SettingRow title="窗口不透明度" description={`调节窗口透明程度，当前不透明度为 ${windowOpacity}%。`}>
                      <div className="font-size-control opacity-control">
                        <input aria-label="窗口不透明度" type="range" min="40" max="100" step="1" value={windowOpacity} onChange={(event) => setWindowOpacity(Number(event.target.value))} style={{ "--range-progress": `${((windowOpacity - 40) / 60) * 100}%` } as CSSProperties} />
                      </div>
                    </SettingRow>
                  </div>
                </div>
              </>}

              {activeNav === 2 && <>
                <div className="settings-card">
                <div className="settings-rows">
                  <SettingRow title="模型配置" description={`当前模型：${savedModel}`}>
                    <Button type="button" variant="outline" className="settings-action-button" onClick={() => setDialog("model")}><Cpu size={15} />配置模型</Button>
                  </SettingRow>
                  <SettingRow title="用量管理" description="查看请求用量、令牌消耗与账户状态。">
                    <Button type="button" variant="outline" className="settings-action-button" onClick={() => setDialog("usage")}><Activity size={15} />查看用量</Button>
                  </SettingRow>
                </div>
                </div>
              </>}
              </motion.section>
            </AnimatePresence>
        </section>
      </div>

      <Dialog open={dialog === "model"} onOpenChange={(open) => { if (!open) setDialog(null) }}>
        <DialogContent className="settings-dialog">
          <DialogHeader><DialogTitle>模型配置</DialogTitle><DialogDescription>服务商、模型名称与 API 地址会保存在本机；API Key 暂不写入本地缓存。</DialogDescription></DialogHeader>
          <div className="settings-form">
            <FormField label="服务商"><SelectSetting label={provider} value={provider} options={["OpenAI 兼容", "OpenAI", "自定义服务"]} onChange={(value) => setProvider(value as "OpenAI 兼容" | "OpenAI" | "自定义服务")} ariaLabel="服务商" /></FormField>
            <FormField label="模型名称"><Input value={modelName} onChange={(event) => setModelName(event.target.value)} placeholder="例如 gpt-4.1-mini" /></FormField>
            <FormField label="API 地址"><Input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" /></FormField>
            <FormField label="API Key"><Input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="输入 API Key" autoComplete="new-password" /></FormField>
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={() => setDialog(null)}>取消</Button><Button type="button" onClick={() => { const nextModel = modelName.trim(); setSavedModel(nextModel || "尚未配置"); updateAppSettings({ modelProvider: provider, modelName: nextModel, baseUrl: baseUrl.trim(), modelConfigured: true }); setDialog(null) }}>保存配置</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "usage"} onOpenChange={(open) => { if (!open) setDialog(null) }}>
        <DialogContent className="settings-dialog usage-dialog">
          <DialogHeader><DialogTitle>用量管理</DialogTitle><DialogDescription>用量统计会在模型服务接入后显示。</DialogDescription></DialogHeader>
          <div className="usage-summary">
            <div className="usage-summary-icon"><Gauge size={19} /></div>
            <div><strong>统计暂不可用</strong><p>当前版本尚未连接用量数据源，因此不会展示估算数据。</p></div>
          </div>
          <div className="usage-detail-list"><div><Wallet size={15} /><span>账户状态</span><strong>待连接</strong></div><div><Activity size={15} /><span>本月用量</span><strong>—</strong></div><div><CircleHelp size={15} /><span>统计周期</span><strong>—</strong></div></div>
          <DialogFooter><Button type="button" onClick={() => setDialog(null)}>完成</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
