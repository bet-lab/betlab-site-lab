// Shared content for the four first-screen directions.
// Facts come from the lab's published record (paper titles, venues, years, DOIs) and from the
// site design spec (menu, research themes, software). Anything illustrative is marked `illustrative`.

export const lab = {
	name: 'betlab',
	fullName: 'Building Energy Technology lab',
	school: 'School of Architecture',
	university: 'Chonnam National University',
	city: 'Gwangju, Korea',
	nameKo: '건물에너지기술 연구실',
	universityKo: '전남대학교 건축학부'
} as const;

/** Menu agreed in the design spec. Default language is English at `/`, Korean under `/ko`. */
export const nav = [
	{ id: 'research', en: 'Research', ko: '연구' },
	{ id: 'projects', en: 'Projects', ko: '프로젝트' },
	{ id: 'software', en: 'Software', ko: '소프트웨어' },
	{ id: 'publications', en: 'Publications', ko: '논문' },
	{ id: 'people', en: 'People', ko: '구성원' },
	{ id: 'news', en: 'News', ko: '소식' },
	{ id: 'blog', en: 'Blog', ko: '블로그' }
] as const;

export const join = { en: 'Join', ko: '합류하기' } as const;

export type TopicId = 'network' | 'probabilistic' | 'ml' | 'exergy';

/** The four research themes in the design spec. */
export const topics: { id: TopicId; en: string; ko: string }[] = [
	{
		id: 'network',
		en: 'Renewable energy networks: design and control',
		ko: '재생에너지 네트워크 설계·제어'
	},
	{ id: 'probabilistic', en: 'Probabilistic forecasting and uncertainty', ko: '확률 예측·불확실성' },
	{ id: 'ml', en: 'Machine-learning forecasting and control', ko: '머신러닝 예측·제어' },
	{ id: 'exergy', en: 'Exergy', ko: '엑서지' }
];

/** Open-source software listed in the design spec (docs live at bet-lab.github.io/<repo>). */
export const software = ['TMHP', 'DeepTimeSeries', 'enex-analysis-engine', 'reference-validator'] as const;

export type Paper = {
	title: string;
	venue: string;
	year: number;
	doi?: string;
	topic: TopicId;
};

/** Recent journal papers from the PI's publication record (titles, venues, years, DOIs verbatim). */
export const papers: Paper[] = [
	{
		title:
			'Thermodynamic modeling of refrigerant cycle in an air-source heat pump boiler and performance validation',
		venue: 'Korean Journal of Air-Conditioning and Refrigeration Engineering',
		year: 2026,
		doi: '10.6110/KJACR.2026.38.11.608',
		topic: 'network'
	},
	{
		title:
			'Dynamic exergy characteristics of ground and ground heat exchanger in a ground source heat pump system',
		venue: 'Journal of the Korean Society for Geothermal and Hydrothermal Energy',
		year: 2026,
		doi: '10.17664/ksghe.2026.22.3.001',
		topic: 'exergy'
	},
	{
		title:
			'Privacy-preserving transfer learning framework for building energy forecasting with fully anonymized data',
		venue: 'Applied Energy',
		year: 2026,
		doi: '10.1016/j.apenergy.2026.127600',
		topic: 'ml'
	},
	{
		title:
			'Transient exergy analysis for heat conduction: Quantitative guidelines for selecting pseudo vs. fully unsteady-state methods',
		venue: 'Case Studies in Thermal Engineering',
		year: 2026,
		doi: '10.1016/j.csite.2025.107464',
		topic: 'exergy'
	},
	{
		title:
			'Performance evaluation of a geothermal energy wall considering effects of groundwater flow with thermal–hydraulic characteristics of soil',
		venue: 'Applied Thermal Engineering',
		year: 2026,
		doi: '10.1016/j.applthermaleng.2025.129185',
		topic: 'network'
	},
	{
		title:
			'Impact of occupant behavior–driven metabolic rate variations on PMV prediction uncertainty through global sensitivity analysis',
		venue: 'Building and Environment',
		year: 2025,
		doi: '10.1016/j.buildenv.2025.113460',
		topic: 'probabilistic'
	},
	{
		title:
			'Dynamic management of ground thermal response uncertainty through temporal analysis of parameter sensitivity',
		venue: 'Applied Energy',
		year: 2024,
		topic: 'probabilistic'
	},
	{
		title:
			'Interpretable deep learning model for load and temperature forecasting: Depending on encoding length, models may be cheating on wrong answers',
		venue: 'Energy and Buildings',
		year: 2023,
		topic: 'ml'
	},
	{
		title: 'Probabilistic uncertainty quantification of borehole thermal resistance in real-world scenarios',
		venue: 'Energy',
		year: 2022,
		topic: 'probabilistic'
	},
	{
		title:
			'Experimental analysis of artificial intelligence-based model predictive control for thermal energy storage under different cooling load conditions',
		venue: 'Sustainable Cities and Society',
		year: 2022,
		topic: 'ml'
	}
];

/**
 * Illustrative numbers for drawings and annotations. They are NOT measurements from the lab.
 * Since 2026-12-04 they are not marked on the screen (a study is treated as a finished page): a
 * study that uses them lists them in its notes instead. `note` remains for the older studies.
 */
export const illustrative = {
	boreholeDepthM: 150,
	undisturbedGroundC: 16.2,
	boreholeCount: 9,
	note: 'Illustrative values, not lab measurements'
} as const;
