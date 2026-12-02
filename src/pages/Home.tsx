import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import GridReveal from "@/components/ui/grid-reveal"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarTrigger/>
      <SidebarInset>
        <div className="flex items-center justify-center p-4 h-full w-full">
            <div className="flex text-center bg-gray-100 items-center justify-center h-[95%] w-[95%] rounded-3xl">
                Something to develop
            </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
