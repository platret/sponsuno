import type { TeamMember } from '../content';

/** "Aurel Eugster" -> "AE": first letter of the first and the last name. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** A founder's portrait for the landing page team row (TeamStrip) and the parked /ueber-uns/ (Team): a monogram
    (decorative: the name follows). The <picture> branch (AVIF, JPEG fallback) stays for a real, consented photo set in
    content.ts (none since 2026-11-25).
    `photoClass` / `monoClass` come from the caller's stylesheet. */
export function Portrait({ member, size, photoClass, monoClass, scroll }: {
  member: TeamMember;
  size: number;
  photoClass: string;
  monoClass: string;
  scroll?: string;
}) {
  if (member.photo) {
    return (
      <picture>
        <source srcSet={member.photo.avif} type="image/avif" />
        <img
          className={photoClass}
          data-scroll={scroll}
          src={member.photo.src}
          alt={member.photo.alt}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
        />
      </picture>
    );
  }
  return <span className={monoClass} data-scroll={scroll} aria-hidden="true">{initials(member.name)}</span>;
}
