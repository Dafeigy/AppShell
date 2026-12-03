import { useEffect, useRef, useState } from "react"
import { Image as ImageIcon, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GridReveal } from "@/components/ui/grid-reveal"

const photo = {
  src: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1600&q=90",
  alt: "群山环抱着宁静湖泊的风景",
}

export function Images() {
  const [src, setSrc] = useState<string | null>(null)
  const [started, setStarted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [replay, setReplay] = useState(0)
  const loadingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (loadingTimer.current) clearTimeout(loadingTimer.current)
  }, [])

  const revealImage = () => {
    if (loadingTimer.current) clearTimeout(loadingTimer.current)
    setStarted(true)
    setLoading(true)
    setSrc(null)
    setReplay((value) => value + 1)
    loadingTimer.current = setTimeout(() => {
      setSrc(photo.src)
      loadingTimer.current = null
    }, 1200)
  }

  return (
    <div className="grid-reveal-demo">
      {!started ? (
        <div className="grid-reveal-skeleton" aria-hidden="true" />
      ) : (
        <GridReveal
          key={replay}
          src={src}
          alt={photo.alt}
          caption={loading ? "正在加载高清图像" : "山间湖泊"}
          aspect={1.6}
          estimatedDuration={3200}
          onRevealComplete={src === photo.src ? () => setLoading(false) : undefined}
          onError={() => setLoading(false)}
          className="grid-reveal-demo-photo"
        />
      )}
      <Button type="button" className="grid-reveal-demo-button" onClick={revealImage} disabled={loading}>
        {started ? <RotateCcw aria-hidden="true" /> : <ImageIcon aria-hidden="true" />}
        {loading ? "加载中…" : started ? "重新播放" : "显示图像"}
      </Button>
    </div>
  )
}
