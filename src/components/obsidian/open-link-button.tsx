interface Props {
  href: string;
  className?: string;
  children: React.ReactNode;
}

export function OpenLinkButton({ href, className, children }: Props) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
