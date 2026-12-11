// The names of the roster's columns, in both languages (the others come from the shared wording).
import type { Text } from '#lib/site/topics.js';

export const say = {
	name: { en: 'Name', ko: '이름' },
	position: { en: 'Position', ko: '과정 · 직위' }
} as const satisfies Record<string, Text>;
