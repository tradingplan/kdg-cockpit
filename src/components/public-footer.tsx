import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="py-12 border-t border-[oklch(0.8690_0.0198_252.8943)]/50 bg-background/50 backdrop-blur-sm mt-auto w-full">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-[oklch(0.4474_0.0343_261.3244)]">
        <div>
          <p>&copy; {new Date().getFullYear()} KDG Labs Cockpit. Desenvolvido para máxima produtividade.</p>
        </div>
        <nav className="flex items-center gap-6 font-medium">
          <Link href="/" className="hover:text-[oklch(0.4284_0.1720_259.7023)] transition-colors">
            Home
          </Link>
          {/* <Link href="/termos" className="hover:text-[oklch(0.4284_0.1720_259.7023)] transition-colors">
            Termos
          </Link> */}
          <Link href="/privacidade" className="hover:text-[oklch(0.4284_0.1720_259.7023)] transition-colors">
            Privacidade
          </Link>
          <Link href="/cookies" className="hover:text-[oklch(0.4284_0.1720_259.7023)] transition-colors">
            Cookies
          </Link>
        </nav>
      </div>
    </footer>
  );
}
