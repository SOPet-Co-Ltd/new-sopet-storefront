export function mergeBlogKeywords(manualTags: string[], autoTags: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const raw of [...manualTags, ...autoTags]) {
    const tag = raw.trim().replace(/\s+/g, ' ');
    if (!tag) {
      continue;
    }
    const key = tag.toLocaleLowerCase('th-TH');
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    merged.push(tag);
  }

  return merged;
}
