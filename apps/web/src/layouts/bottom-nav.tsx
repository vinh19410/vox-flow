import { useRouterState } from "@tanstack/react-router";
import { CreditCard, LogOut, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@vox-flow/ui/components/dropdown-menu";

import { useApp } from "@/features/app-state/types";
import { useBillingStatus } from "@/features/billing/use-billing-status";
import { useSignOut } from "@/hooks/use-sign-out";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/ds/logo";

import { HeaderCreditBadge } from "./credit-balance";
import { NAV_ITEMS, resolveActiveNav } from "./nav-items";
export function BottomNav() {
  const { s, go } = useApp();
  const billing = useBillingStatus();
  const activeSub = billing.status?.subscription ?? null;
  const planName = billing.isLoaded ? activeSub?.planName : s.plan?.name;
  const signOut = useSignOut();
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const active = resolveActiveNav(pathname);
  const { data: session } = authClient.useSession();
  // Session user wins over app state; fallback to email prefix or "Học viên"
  const displayName = session?.user?.name || s.name || (session?.user?.email ? session.user.email.split("@")[0] : "") || "Học viên";
  const email = session?.user?.email;

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-5 py-3 backdrop-blur lg:hidden">
        <Logo />
        <div className="flex items-center gap-2.5">
          <HeaderCreditBadge />
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Tài khoản người dùng"
              className="grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full bg-brand-soft text-sm font-bold text-brand transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {session?.user?.image ? (
                <img
                  src={session.user.image}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                displayName.charAt(0).toUpperCase()
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-56 rounded-2xl border border-line bg-paper p-1.5 shadow-lg"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-3 py-2 text-left">
                  <div className="truncate text-sm font-semibold text-ink">{displayName}</div>
                  {email && <div className="truncate text-xs text-subtle">{email}</div>}
                  <div className="mt-0.5 inline-block text-[11px] font-medium text-brand">
                    {planName ? `Gói ${planName}` : "Gói Miễn phí"}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1" />
                <DropdownMenuItem
                  onClick={() => go("profile")}
                  className="cursor-pointer gap-2.5 rounded-xl px-3 py-2 text-xs font-medium"
                >
                  <User size={16} className="text-subtle" />
                  <span>Hồ sơ cá nhân</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => go("billing")}
                  className="cursor-pointer gap-2.5 rounded-xl px-3 py-2 text-xs font-medium"
                >
                  <CreditCard size={16} className="text-subtle" />
                  <span>Gói & thanh toán</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1" />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => void signOut()}
                  className="cursor-pointer gap-2.5 rounded-xl px-3 py-2 text-xs font-medium"
                >
                  <LogOut />
                  <span>Đăng xuất</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {NAV_ITEMS.map((n) => (
          <button
            key={n.id}
            onClick={() => go(n.id)}
            className={
              active === n.id
                ? "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-brand"
                : "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-subtle"
            }
          >
            <n.icon size={20} strokeWidth={1.8} />
            {n.short}
          </button>
        ))}
      </nav>
    </>
  );
}
