// The direction studies served by this spike. Each lives in its own route and its own
// `src/lib/<slug>/` folder so the studies never share styling.
// Round 1 scenes centred on ground heat exchange (kept as research-topic assets); round 2 keeps
// each design language and recasts the scene as the landing's starting point: buildings, cities
// and energy systems improved through data science, Bayesian statistics and AI.
export const directions = [
	{ slug: 'a2-instrument', round: 2, label: 'A2', name: 'Dark instrument', nameKo: '어두운 계측기·과학', primary: 'Modal' },
	{ slug: 'b2-cinematic', round: 2, label: 'B2', name: 'Cinematic industrial film', nameKo: '시네마틱 산업 영상', primary: 'T1 Energy' },
	{ slug: 'c2-editorial', round: 2, label: 'C2', name: 'Light editorial data', nameKo: '밝은 편집·데이터', primary: 'Etched' },
	{ slug: 'd2-nature', round: 2, label: 'D2', name: 'Natural photography + WebGL', nameKo: '실사·자연 + WebGL 효과', primary: 'Until Labs' },
	{ slug: 'a-instrument', round: 1, label: 'A', name: 'Dark instrument', nameKo: '어두운 계측기·과학', primary: 'Modal' },
	{ slug: 'b-cinematic', round: 1, label: 'B', name: 'Cinematic industrial film', nameKo: '시네마틱 산업 영상', primary: 'T1 Energy' },
	{ slug: 'c-editorial', round: 1, label: 'C', name: 'Light editorial data', nameKo: '밝은 편집·데이터', primary: 'Etched' },
	{ slug: 'd-nature', round: 1, label: 'D', name: 'Natural photography + WebGL', nameKo: '실사·자연 + WebGL 효과', primary: 'Until Labs' }
] as const;
