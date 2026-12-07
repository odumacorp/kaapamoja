import { AppNav } from "@/components/app/AppNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-20 md:pb-0 md:pl-24">
      {children}
      <AppNav />
    </div>
  );
}
