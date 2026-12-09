import Link from 'next/link';

interface WordmarkProps {
  /** Type size in px. 30 for a web page header, 64 for a hero. */
  size?: number;
  href?: string;
  className?: string;
}

/**
 * The PinUp wordmark: lowercase Geist Black on the signature red bar.
 * Bar geometry lives in globals.css (.wordmark) and scales with font size.
 */
export function Wordmark({ size = 30, href, className = '' }: WordmarkProps) {
  const style = { fontSize: `${size}px` };
  if (href) {
    return (
      <Link href={href} className={`wordmark ${className}`} style={style} aria-label="PinUp home">
        pinup
      </Link>
    );
  }
  return (
    <span className={`wordmark ${className}`} style={style}>
      pinup
    </span>
  );
}
