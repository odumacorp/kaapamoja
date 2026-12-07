import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, ClipboardList, CreditCard, FileText, Flag, ListChecks, Settings, ShieldCheck, Users, UserCog } from "lucide-react";
import { can, requireStaff, type Permission } from "@/lib/admin";
import { LogoMark } from "@/components/brand/Logo";
import { SetupNote } from "@/components/SetupNote";
import { supabaseConfigured } from "@/lib/supabase/env";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: { default: "Admin", template: `%s | ${brand.name} admin` }, robots: { index: false, follow: false } };

const nav: { href: string; label: string; icon: typeof Users; perm?: Permission }[] = [
  { href: "/admin", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/users", label: "Users", icon: Users, perm: "users" },
  { href: "/admin/listings", label: "Listings", icon: ListChecks, perm: "listings" },
  { href: "/admin/reports", label: "Reports", icon: Flag, perm: "reports" },
  { href: "/admin/verifications", label: "Verification", icon: ShieldCheck, perm: "verifications" },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, perm: "payments" },
  { href: "/admin/content", label: "Landing page", icon: FileText, perm: "content" },
  { href: "/admin/settings", label: "Settings", icon: Settings, perm: "settings" },
  { href: "/admin/team", label: "Team", icon: UserCog, perm: "team" },
  { href: "/admin/audit", label: "Audit log", icon: ClipboardList },
];

// Every admin page runs through this layout, so the role check happens on the server for all of them.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured) return <SetupNote />;
  const staff = await requireStaff();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-white md:min-h-dvh md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 p-4"><LogoMark size={32} /><span className="font-display font-extrabold">Admin</span><span className="ml-auto text-xs text-muted">{staff.role}</span></div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:overflow-visible">
          {nav.filter((n) => !n.perm || can(staff, n.perm)).map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-primary-soft hover:text-foreground"><Icon size={18} aria-hidden />{label}</Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 p-4 md:p-8">{children}</div>
    </div>
  );
}
