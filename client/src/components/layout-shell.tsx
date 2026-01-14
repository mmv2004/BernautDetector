import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  BarChart, 
  LogOut, 
  Menu,
  ClipboardList,
  Home,
  BookOpen
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  const psychNav: NavItem[] = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Tests Library", href: "/tests", icon: FileText },
    { label: "Clients", href: "/clients", icon: Users },
    { label: "Analytics", href: "/analytics", icon: BarChart },
  ];

  const clientNav: NavItem[] = [
    { label: "Home", href: "/client/dashboard", icon: Home },
    { label: "My Tests", href: "/client/tests", icon: ClipboardList },
    { label: "Results", href: "/client/results", icon: BarChart },
    { label: "Theory", href: "/theory", icon: BookOpen },
  ];

  const navItems = user?.role === 'psychologist' ? psychNav : clientNav;

  const NavContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <h2 className="text-xl font-bold font-serif text-primary">PsychoMetric</h2>
        <p className="text-xs text-muted-foreground mt-1">Professional Burnout Assessment</p>
      </div>
      
      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className={cn(
            "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
            location === item.href 
              ? "bg-primary text-white shadow-md shadow-primary/20" 
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}>
            <item.icon className={cn(
              "w-5 h-5",
              location === item.href ? "text-white" : "text-muted-foreground group-hover:text-primary"
            )} />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-bold">
            {user?.username.substring(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">{user?.fullName || user?.username}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
          </div>
        </div>
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-muted/20">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 bg-white border-r border-border fixed inset-y-0 z-20">
        <NavContent />
      </aside>

      {/* Mobile Header & Sidebar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-border z-30 px-4 flex items-center justify-between">
        <span className="font-bold font-serif text-lg text-primary">PsychoMetric</span>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <NavContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 pt-20 md:pt-8 animate-in fade-in duration-500">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
