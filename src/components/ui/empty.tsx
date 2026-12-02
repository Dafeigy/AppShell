import { PanelsTopLeft } from "lucide-react"

type EmptyProps = {
  title: string
  description?: string
}

export function Empty({ title, description }: EmptyProps) {
  return (
    <div className="empty-state">
      <div className="empty-illustration" aria-hidden="true">
        <div className="empty-orbit empty-orbit-one" />
        <div className="empty-orbit empty-orbit-two" />
        <div className="empty-icon"><PanelsTopLeft size={42} strokeWidth={1.3} /></div>
      </div>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  )
}
