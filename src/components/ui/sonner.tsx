import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ theme: themeOverride, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const activeTheme = themeOverride ?? theme
  const dark = activeTheme === "dark"
  const background = dark ? "#26282f" : "#fff"
  const foreground = dark ? "#e6e7eb" : "#303640"
  const border = dark ? "#383b44" : "#efebe8"

  return (
    <Sonner
      theme={activeTheme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": background,
          "--normal-text": foreground,
          "--normal-border": border,
          "--success-bg": background,
          "--success-text": foreground,
          "--success-border": border,
          "--info-bg": background,
          "--info-text": foreground,
          "--info-border": border,
          "--warning-bg": background,
          "--warning-text": foreground,
          "--warning-border": border,
          "--error-bg": background,
          "--error-text": foreground,
          "--error-border": border,
          "--border-radius": "13px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
