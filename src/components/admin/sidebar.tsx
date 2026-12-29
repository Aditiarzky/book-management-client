import { cn } from "@/lib/utils";
import { BookOpen, FileText, Tags, LayoutDashboard, LogOut, ExternalLink } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const menuItems = [
  { id: "dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { id: "books", label: "Buku", icon: BookOpen },
  { id: "chapters", label: "Chapter", icon: FileText },
  { id: "genres", label: "Genre", icon: Tags },
];

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (!window.confirm("Keluar dari panel admin?")) return;
    try { await logout(); toast.success("Berhasil logout"); navigate({ to: "/login" }); }
    catch { toast.error("Gagal logout"); }
  };

  // Satu daftar menu: sidebar di desktop, tab bawah di HP (terjangkau ibu jari).
  const item = (id: string, label: string, Icon: typeof BookOpen, onClick: () => void) => (
    <button key={id} type="button" onClick={onClick} aria-current={activeTab === id ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium lg:flex-none lg:flex-row lg:gap-3 lg:px-3 lg:py-2.5 lg:text-sm",
        activeTab === id ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900",
      )}>
      <Icon className="h-5 w-5 lg:h-4 lg:w-4" />
      {label}
    </button>
  );

  return (
    <nav aria-label="Menu admin" className="fixed inset-x-0 bottom-0 z-40 flex gap-1 border-t border-gray-100 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0 lg:flex-col lg:border-r lg:border-t-0 lg:p-3">
      <p className="hidden px-3 py-3 text-base font-semibold text-gray-900 lg:block">Riztranslation</p>
      {menuItems.map(({ id, label, icon }) => item(id, label, icon, () => onTabChange(id)))}
      <div className="hidden lg:block lg:flex-1" />
      {item("site", "Lihat situs", ExternalLink, () => navigate({ to: "/" }))}
      {item("logout", "Keluar", LogOut, handleLogout)}
    </nav>
  );
}
