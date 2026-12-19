import Link from "next/link";
import AuthControls from "@/components/AuthControls";
import NavigationLinks from "@/components/NavigationLinks";
import WorkspaceSwitcher from "@/components/WorkspaceSwitcher";

export default async function Navigation() {
  return (
    <nav className="sticky top-0 z-40 border-b border-line bg-char/80 backdrop-blur-sm">
      <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <Link href="/" className="flex items-center gap-2 font-serif text-xl italic text-bone">
          Heatrace<span className="text-spark">.</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-3">
          <WorkspaceSwitcher />
          <NavigationLinks />
          <AuthControls />
        </div>
      </div>
    </nav>
  );
}
