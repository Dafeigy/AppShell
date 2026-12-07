import { useState } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export function InteractionShowcase() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)

  return (
    <div className="interaction-showcase">
      <div className="interaction-intro">
        <h1>交互组件</h1>
        <p>点击按钮，预览常用交互组件。</p>
      </div>

      <div className="interaction-card">
        <div className="interaction-card-copy">
          <h2>快速预览</h2>
          <p>选择一个组件查看它的交互效果。</p>
        </div>
        <ButtonGroup className="interaction-button-group" aria-label="交互组件示例">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger render={<Button variant="outline" />}>Drawer</SheetTrigger>
            <SheetContent side="right" className="w-[min(440px,90vw)] sm:max-w-none">
              <SheetHeader className="demo-sheet-header">
                <SheetTitle>Drawer 抽屉</SheetTitle>
                <SheetDescription>从右侧滑出的面板，适合承载辅助内容。</SheetDescription>
              </SheetHeader>
              <div className="demo-sheet-body">这里可以放置详情、设置或其他辅助内容。</div>
              <SheetFooter><Button variant="outline" onClick={() => setDrawerOpen(false)}>完成</Button></SheetFooter>
            </SheetContent>
          </Sheet>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button variant="outline" />}>Dialog</DialogTrigger>
            <DialogContent className="demo-dialog-content">
              <DialogHeader>
                <DialogTitle>Dialog 对话框</DialogTitle>
                <DialogDescription>居中显示的对话框，适合聚焦处理当前任务。</DialogDescription>
              </DialogHeader>
              <p className="demo-dialog-body">这是一个 Dialog 示例。可点击右上角关闭按钮、遮罩区域或按 Esc 键关闭。</p>
              <DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button><Button onClick={() => setDialogOpen(false)}>确定</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
            <AlertDialogTrigger render={<Button variant="outline" />}>Alert Dialog</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>确定要删除这个项目吗？</AlertDialogTitle>
                <AlertDialogDescription>删除后将无法恢复，项目中的所有数据也会被永久移除。</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => setAlertOpen(false)}>删除项目</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </ButtonGroup>
      </div>

      <div className="interaction-card">
        <div className="interaction-card-copy">
          <h2>Toast</h2>
          <p>选择一种 rareui Toast 样式，预览右下角的反馈提示。</p>
        </div>
        <ButtonGroup className="interaction-button-group" aria-label="Toast 样式示例">
          <Button variant="outline" onClick={() => toast.success("操作成功", { description: "更改已成功保存。" })}>Success</Button>
          <Button variant="outline" onClick={() => toast.error("操作失败", { description: "请检查后重试。" })}>Error</Button>
          <Button variant="outline" onClick={() => toast.warning("请注意", { description: "此操作可能影响现有数据。" })}>Warning</Button>
          <Button variant="outline" onClick={() => toast.info("提示信息", { description: "这里是一条补充说明。" })}>Info</Button>
          <Button variant="outline" onClick={() => toast.promise(
            new Promise<string>((resolve) => window.setTimeout(() => resolve("准备就绪"), 1200)),
            {
              loading: "正在处理…",
              success: (result) => result,
              error: "处理失败",
            },
            { description: "Promise 状态会在完成后自动更新。" },
          )}>Promise</Button>
          <Button variant="outline" onClick={() => toast("项目已删除", {
            description: "该项目已移至回收站。",
            action: {
              label: "撤销",
              onClick: () => toast.success("已撤销", { description: "项目已恢复。" }),
            },
          })}>Undo</Button>
        </ButtonGroup>
      </div>
    </div>
  )
}
