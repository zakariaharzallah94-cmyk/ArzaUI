import type { AnchorHTMLAttributes, ReactNode } from "react";

type P = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode };

// Remplace next/link dans l'aperçu : « /app » et « / » changent de page sans recharger
export default function Link({ href, children, ...rest }: P) {
  const interne = href.startsWith("/");
  return (
    <a
      {...rest}
      href={interne ? "#" : href}
      onClick={(e) => {
        if (!interne) return;
        e.preventDefault();
        (window as unknown as { aller: (h: string) => void }).aller(href);
      }}
    >
      {children}
    </a>
  );
}
