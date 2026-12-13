import BottomNav from "@/components/BottomNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh sm:bg-maroon">
      <main className="mx-auto min-h-dvh max-w-md bg-paper px-4 pt-4 pb-24">{children}</main>
      <BottomNav />
    </div>
  );
}
