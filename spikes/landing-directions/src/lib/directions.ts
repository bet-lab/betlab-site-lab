// The four direction studies served by this spike. Each lives in its own route and its own
// `src/lib/<slug>/` folder so the studies never share styling.
export const directions = [
	{
		slug: 'a-instrument',
		label: 'A',
		name: 'Dark instrument',
		nameKo: '어두운 계측기·과학',
		primary: 'Modal'
	},
	{
		slug: 'b-cinematic',
		label: 'B',
		name: 'Cinematic industrial film',
		nameKo: '시네마틱 산업 영상',
		primary: 'T1 Energy'
	},
	{
		slug: 'c-editorial',
		label: 'C',
		name: 'Light editorial data',
		nameKo: '밝은 편집·데이터',
		primary: 'Etched'
	},
	{
		slug: 'd-nature',
		label: 'D',
		name: 'Natural photography + WebGL',
		nameKo: '실사·자연 + WebGL 효과',
		primary: 'Until Labs'
	}
] as const;
