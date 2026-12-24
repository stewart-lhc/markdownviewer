type BrandLinkProps = {
  ariaLabel?: string;
  className?: string;
  compact?: boolean;
  href?: string;
  label?: string;
  title?: string;
};

function joinClasses(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function BrandLink({
  ariaLabel = "Markdownviewer home",
  className,
  compact = false,
  href = "/",
  label,
  title
}: BrandLinkProps) {
  return (
    <a
      aria-label={ariaLabel}
      className={joinClasses("brand-link", compact && "brand-link--compact", className)}
      href={href}
      title={title}
    >
      <img alt="" aria-hidden="true" className="brand-mark" width={32} height={32} src="/markdownviewer-icon.svg" />
      {label ? <span className="brand-link__label">{label}</span> : null}
    </a>
  );
}
