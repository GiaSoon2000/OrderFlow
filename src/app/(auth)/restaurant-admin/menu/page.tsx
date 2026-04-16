import { MenuEditor } from "./components/menu-editor";

export default function MenuManagementPage() {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Menu Management</h1>
          <p className="text-muted-foreground">Organize your menu categories and items.</p>
        </div>
      </div>
      <MenuEditor />
    </>
  )
}
