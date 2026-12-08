// Which studies have a spec file (./studies/<slug>.json), known from the file names alone: the
// board asks this before it shows a 스펙 button, and must not load the specs to find out.
const files = import.meta.glob('./studies/*.json');
const slugs = new Set(Object.keys(files).map((p) => p.slice('./studies/'.length, -'.json'.length)));

/** True when the study has a spec to open on the 스펙 tab. */
export const hasSpec = (slug: string) => slugs.has(slug);
