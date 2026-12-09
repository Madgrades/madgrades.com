export interface Contributor {
  readonly handle: string;
  /** Public display name when distinct from the GitHub handle. */
  readonly name?: string;
}

export function githubProfileUrl(handle: string): string {
  return `https://github.com/${encodeURIComponent(handle)}`;
}

export function githubAvatarUrl(handle: string): string {
  return `https://avatars.githubusercontent.com/${encodeURIComponent(handle)}?s=80`;
}

export function contributorLabel(contributor: Contributor): string {
  return contributor.name ?? `@${contributor.handle}`;
}

export function contributorInitials(contributor: Contributor): string {
  const source = contributor.name ?? contributor.handle;
  const parts = source
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

// Audited from public Madgrades GitHub repositories; excludes bots and
// promo-only PRs.
export const contributors: readonly Contributor[] = [
  { handle: "thekeenant", name: "Keenan Thompson" },
  { handle: "CadenKruckeberg", name: "Caden Kruckeberg" },
  { handle: "samyak-here" },
  { handle: "Jingmozhiyu", name: "Yinwen Gong" },
  { handle: "kmui2", name: "Kevin Mui" },
  { handle: "betrayy" },
  { handle: "GalaxySH", name: "Stefan Hauge" },
  { handle: "m-cro", name: "ro" },
  { handle: "jamesjulich", name: "James Julich" },
  { handle: "odysa", name: "Chengxu Bian" },
  { handle: "sgoggins", name: "Sean P. Goggins" },
];
