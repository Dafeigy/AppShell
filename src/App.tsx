import { useEffect, useState } from "react"
import "./App.css"
import Home from "@/pages/Home"
import { initializeAppSettings, type AppSettings } from "@/lib/settings-storage"

export default function App() {
  const [settings, setSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    let active = true
    void initializeAppSettings().then((loaded) => {
      if (active) setSettings(loaded)
    })
    return () => { active = false }
  }, [])

  return settings ? <Home initialSettings={settings} /> : null
}
