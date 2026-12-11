// The wall's choice of group, in both languages.
import type { Text } from '#lib/site/topics.js';

export const say = {
	groups: { en: 'Show', ko: '보기' },
	everyone: { en: 'Everyone', ko: '전체' }
} as const satisfies Record<string, Text>;
