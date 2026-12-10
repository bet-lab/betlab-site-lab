import type { EntryGenerator } from './$types';

// The list in both languages: no page of the site links here, so the build is told.
export const entries: EntryGenerator = () => [{}, { lang: 'ko' }];
