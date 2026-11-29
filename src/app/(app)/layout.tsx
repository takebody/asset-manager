import Link from "next/link";
import { signOut } from "@/app/login/actions";

const NAV = [
  { href: "/", label: "대시보드" },
  { href: "/assets", label: "자산" },
  { href: "/accounts", label: "계좌" },
];

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3">
          <span className="font-semibold">Asset Manager</span>
          <nav className="flex flex-1 gap-1 overflow-x-auto text-sm">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-3 py-1.5 whitespace-nowrap hover:bg-zinc-100">
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={signOut}>
            <button className="text-sm text-zinc-500 hover:text-zinc-900">로그아웃</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  );
}
