import { SetupNote } from "@/components/SetupNote";
import { supabaseConfigured } from "@/lib/supabase/env";
import { AppNav } from "@/components/app/AppNav";
import { AppTopBar } from "@/components/BackHome";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured) return <SetupNote />;
  return (
    <div className="min-h-dvh pb-20 md:pb-0 md:pl-24">
      <AppTopBar />
      {children}
      <AppNav />
    </div>
  );
}
