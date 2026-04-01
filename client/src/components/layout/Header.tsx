import { useState } from "react";
import { Link } from "wouter";
import { Sparkles, LogOut, User } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AuthModal } from "@/components/auth/AuthModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export function Header() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const { user, isLoading, logout } = useAuth();

  function openSignIn() {
    setAuthTab("login");
    setAuthOpen(true);
  }

  function openGetStarted() {
    setAuthTab("register");
    setAuthOpen(true);
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="size-5 text-primary" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">
              ReviewAI
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/" className="hover:text-primary transition-colors">Generator</Link>
            <Link href="/tools" className="hover:text-primary transition-colors" data-testid="link-tools">Screen Reader</Link>
            <a href="#history" className="hover:text-primary transition-colors">History</a>
          </nav>

          <div className="flex items-center gap-4">
            {isLoading ? (
              <div className="h-8 w-20 rounded-full bg-muted animate-pulse" />
            ) : user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    data-testid="button-user-menu"
                    className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium border hover:bg-muted transition-colors"
                  >
                    <div className="size-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="size-3.5 text-primary" />
                    </div>
                    <span className="hidden sm:block max-w-[120px] truncate">{user.name}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <span className="font-medium text-sm truncate">{user.name}</span>
                      <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    data-testid="button-logout"
                    onClick={() => logout()}
                    className="text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="size-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <button
                  data-testid="button-sign-in"
                  onClick={openSignIn}
                  className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  Sign In
                </button>
                <button
                  data-testid="button-get-started"
                  onClick={openGetStarted}
                  className="hidden sm:block px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        defaultTab={authTab}
      />
    </>
  );
}
