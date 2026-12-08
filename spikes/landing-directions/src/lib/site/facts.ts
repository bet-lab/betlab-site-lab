// What the pages say about the lab. Everything here is already public: the lab's current website
// (its statement, members, news, notes on its research), its GitHub organization, and the group
// leader's contact details and record. Wording written for this study lives in copy.ts and topics.ts.
import type { TopicId } from './topics.js';

export const lab = {
	name: 'betlab',
	fullName: 'Building Energy Technology lab',
	school: 'School of Architecture',
	university: 'Chonnam National University',
	/** The lab's own statement. */
	statement: [
		'Building Energy Technology lab (betlab) at Chonnam National University deals with engineering problems to provide a comfortable and safe built environment in an energy efficient way.',
		'We seek practical and novel solutions to energy and environmental problems occurring in the built environment by leveraging the domain knowledge of building physics and data science.'
	],
	github: 'https://github.com/bet-lab'
} as const;

export const contact = {
	email: 'wonjun.choi@jnu.ac.kr',
	phone: '+82-62-530-1634',
	place: 'School of Architecture, Chonnam National University',
	address: 'Eng. Bld. #2-202, 77, Yongbong-ro, Buk-gu, Gwangju, 61186, Republic of Korea'
} as const;

export const leader = {
	name: 'Wonjun Choi',
	title: 'Associate Professor',
	affiliation: 'School of Architecture, Chonnam National University',
	email: contact.email,
	education: [
		['2015', 'Ph.D. in Architecture, University of Tokyo, Japan'],
		['2011', 'M.Sc. in Architectural Engineering, University of Seoul, Korea'],
		['2009', 'B.Sc. in Architectural Engineering, University of Seoul, Korea']
	],
	teaching: {
		undergraduate: [
			'Building Facilities',
			'Technologies for Zero Energy Building',
			'Building Energy Simulation',
			'Design and Control of the Built Environment',
			'Building Environment'
		],
		graduate: [
			'Technologies for Zero Energy Building',
			'Exergy Analyses for the Built Environment',
			'Data-Driven Building Energy Technologies',
			'Renewable Energy Systems',
			'Advanced Building Physics and Building Energy Simulation'
		]
	}
} as const;

export type Member = { name: string; role: string; interest?: string };
export const members: { group: 'graduate' | 'undergraduate'; people: Member[] }[] = [
	{
		group: 'graduate',
		people: [
			{ name: 'Habin Jo', role: "Integrated Master's and Doctoral program", interest: 'Exergy analysis of the built environment' },
			{ name: 'Suhyun Park', role: "Master's program", interest: 'Exergy analysis of energy systems' }
		]
	},
	{ group: 'undergraduate', people: [{ name: 'Taegyu Park', role: 'Research assistant' }] }
];

export type Repo = {
	name: string;
	/** The repository's own description. */
	about: string;
	language: string;
	docs?: string;
	topics: TopicId[];
};
const repo = (name: string, about: string, language: string, topicIds: TopicId[], docs?: string): Repo => ({
	name,
	about,
	language,
	topics: topicIds,
	docs
});
/** Public repositories of the lab's GitHub organization that describe themselves. */
export const repos: Repo[] = [
	repo('TMHP', 'Thermodynamic model for heat pumps', 'Python', ['renewable'], 'https://bet-lab.github.io/TMHP/'),
	repo(
		'DeepTimeSeries',
		'Deep learning library for time series forecasting based on PyTorch',
		'Python',
		['ai'],
		'https://bet-lab.github.io/DeepTimeSeries/'
	),
	repo(
		'enex-analysis-engine',
		'Energy-Exergy Analysis Engine for Building Energy Systems',
		'Python',
		['exergy'],
		'https://bet-lab.github.io/enex-analysis-engine'
	),
	repo(
		'reference-validator',
		'Validate cited references from a BibTeX file',
		'Python',
		[],
		'https://bet-lab.github.io/reference-validator'
	),
	repo('PPTL', 'Privacy preserving transfer learning framework for anonymized time-series data', 'Shell', ['ai']),
	repo(
		'ceit',
		'CEiT: Contextually Extended iTransformer for query-based virtual sensing in heterogeneous spatial sensor networks',
		'Python',
		['ai']
	)
];
export const repoUrl = (name: string) => `${lab.github}/${name}`;

/** A published dataset of the lab. */
export const datasets = [
	{
		title: 'Two thermal performance test (TPT) datasets of a single U-tube borehole heat exchanger with inlet setpoint temperatures of 30 °C and 40 °C',
		venue: 'Data in Brief',
		year: 2018
	}
] as const;

export type NewsKind = 'conference' | 'activity' | 'award' | 'paper';
export type NewsItem = { date: string; until?: string; title: string; kind: NewsKind };
/** The lab's news of 2025 and 2026, newest first. */
export const news: NewsItem[] = [
	{ date: '2026-10-29', until: '2026-10-30', title: '2026 KSGHE Autumn Conference', kind: 'conference' },
	{ date: '2026-08-11', until: '2026-08-28', title: 'Collaborative research with University of Cambridge', kind: 'activity' },
	{ date: '2026-06-26', title: 'Excellent presentation paper award at the summer conference of SAREK 2026', kind: 'award' },
	{ date: '2026-06-24', until: '2026-06-26', title: '2026 SAREK Summer Conference', kind: 'conference' },
	{ date: '2026-05-16', title: '2026 AIK Spring Conference', kind: 'conference' },
	{ date: '2026-04-14', until: '2026-04-18', title: 'Collaborative research with Prof. Shukuya in Korea', kind: 'activity' },
	{
		date: '2026-01-15',
		until: '2026-01-30',
		title: 'Collaborative research with Hosei university and Tokyo city university',
		kind: 'activity'
	},
	{ date: '2026-01-07', title: 'Seminar on refrigerant trends and heat pump systems with Prof. Moonkeun Kim', kind: 'activity' },
	{ date: '2025-11-28', title: 'Excellent presentation paper award at the winter conference of SAREK 2025', kind: 'award' },
	{ date: '2025-11-28', title: '2025 SAREK winter Conference', kind: 'conference' },
	{ date: '2025-11-14', title: '2025 KIAEBS Autumn Conference', kind: 'conference' },
	{ date: '2025-11-03', title: '2025 KSGHE Autumn Conference', kind: 'conference' },
	{ date: '2025-10-30', title: 'Excellent paper award at the autumn conference of KSGHE 2025', kind: 'award' },
	{ date: '2025-10-22', until: '2025-10-29', title: 'Collaborative research with Prof. Shukuya in Korea', kind: 'activity' },
	{ date: '2025-09-11', title: 'The 2nd Green Building Future Forum 2025', kind: 'activity' },
	{ date: '2025-09-03', until: '2025-09-04', title: 'Workshop on Public Green Remodeling Policies and Research', kind: 'activity' },
	{ date: '2025-07-08', title: '2025 COBEE Conference', kind: 'conference' },
	{ date: '2025-07-02', title: 'Visit to Technical University of Denmark', kind: 'activity' },
	{ date: '2025-06-19', title: 'Excellent presentation paper award at the summer conference of SAREK 2025', kind: 'award' },
	{ date: '2025-06-18', until: '2025-06-20', title: '2025 SAREK Summer Conference', kind: 'conference' },
	{ date: '2025-05-02', title: '2025 AIK Spring Conference', kind: 'conference' },
	{ date: '2025-04-04', title: '2025 BRL Kickoff Meeting', kind: 'activity' },
	{ date: '2025-01-08', until: '2025-01-22', title: 'Collaborative research with Prof. Shukuya and Prof. Kayo', kind: 'activity' }
];

/** What the lab asks of prospective students (from its notes for prospective members). */
export const study = {
	intro:
		'The betlab focuses on addressing the complex challenges of energy and environmental issues within the built environment. By integrating the principles of building physics with the advanced techniques of data science, we aim to pioneer solutions that are not only innovative but also practical and impactful. We are looking for students who are full of intellectual curiosity and highly motivated.',
	fit: [
		'want to acquire knowledge in building physics including building energy systems and data science.',
		'aspire to grow as an engineer or researcher in the built environment and energy field or a data analyst capable of collaborating with various engineering disciplines.',
		'are interested in startups that create value by providing services in demand.',
		'enjoy following changes caused by technological advancements and innovations.',
		'are familiar with keywords such as energy, environment, technology, and data science.'
	],
	disciplines: [
		'Building physics (heat and mass transfer, fluid dynamics, thermodynamics)',
		'Numerical analysis',
		'Optimization theory',
		'Machine learning',
		'Bayesian statistics'
	],
	tools: [
		['Programming', 'Python'],
		['Data analysis', 'Pandas'],
		['Scientific computing', 'SciPy, NumPy, SymPy'],
		['Machine learning', 'TensorFlow, scikit-learn, PyTorch, Keras'],
		['Statistical analysis', 'statsmodels, PyMC'],
		['Data visualization', 'Matplotlib, plotly, Bokeh, Figma, D3.js'],
		['Building energy simulation', 'EnergyPlus, OpenStudio, DesignBuilder, Dymola, Modelica (Buildings library)']
	]
} as const;

/** The lab's own notes on two pieces of its research, used on those areas' pages. */
export const features = {
	ai: {
		title: 'Interpretable deep learning model for load and temperature forecasting: Depending on encoding length, models may be cheating on wrong answers',
		venue: 'Energy and Buildings · 2023',
		body: [
			'Data-driven time-series forecasting models for model predictive control of building energy systems have an autoregressive structure that accepts historical data as input. One customary practice is to encode the past 24 h of data to extract daily periodicity information when forecasting 24 h ahead. However, deep learning models have different forecasting mechanisms than traditional time-series models that decompose periodicity. This study focuses on the impact of encoding length in deep learning models used for building energy demand forecasting.',
			'To investigate this, we developed an interpretable deep learning model using an attention mechanism and gated recurrent units. We tested three different encoding lengths: 8 hours, 24 hours, and 168 hours for 24-h-ahead forecasting of zone temperatures and loads.',
			"The findings revealed that the choice of encoding length significantly impacts the model's forecasting behavior and performance. The 24-hour and 168-hour models rely heavily on daily periodicity information, while the 8-hour model depends more on recent state information. This makes the latter more adaptable to sudden changes, providing better accuracy when boundary conditions deviate from typical daily patterns."
		]
	},
	exergy: {
		title: 'Unsteady-state exergy analysis',
		venue: '',
		body: [
			'The application of the steady-state assumption to systems with high thermal inertia may decrease the reliability of results due to significant transient effect. However, in the field of exergy analysis, there is no proper unsteady-state exergy analysis method, which hinders the ability to obtain reliable results.',
			'To address this problem, fully unsteady-state exergy analysis in heat conduction process is formulated. This study presents the partial differential equation of the unsteady-state exergy balance and explains how it can be solved numerically.',
			'The developed unsteady-state exergy analysis method maintains physical integrity by accounting the exergy storage in the exergy balance. Through this method, it becomes possible to capture the spatiotemporal exergetic behavior of the system.'
		]
	}
} as const;

/** How three of the tools describe themselves: the opening of each repository's own README. */
export const readme: Record<string, { body: string[]; points?: [string, string][] }> = {
	TMHP: {
		body: [
			'TMHP is a Python library of thermodynamic cycle models for heat pumps. The released public model families currently cover air-, ground-, and water-source DHW boilers plus air- and ground-source space-conditioning heat pumps for heating and cooling.',
			'Each released cycle-resolved model family solves the same closed refrigerant cycle from first principles — no manufacturer-specific curve fits, no per-unit recalibration. Swap the refrigerant, change the source side, or move the operating point, and the shared core produces a coherent answer.',
			'TMHP is now also an integration package. The same cycle-resolved heat-pump core can run natively in Python, answer a building-simulator plant callback, or be exported as FMI 2.0 and FMI 3.0 Co-Simulation FMUs.'
		],
		points: [
			[
				'Physics beyond catalogue curves',
				'Refrigerant state points, compressor work, heat exchangers, COP, and convergence diagnostics from a shared thermodynamic cycle core'
			],
			['Building-simulation coupling', 'EnergyPlus Python Plugin support for plant-loop surrogate modeling'],
			[
				'Reproducible validation',
				'Shared catalogue parity harness applies shipped defaults with source provenance and explicit evidence limits'
			]
		]
	},
	'reference-validator': {
		body: [
			'A powerful tool to validate and enrich BibTeX entries using metadata from Crossref, arXiv, and Google Scholar. It helps ensure your bibliography is accurate, complete, and up-to-date.'
		],
		points: [
			['DOI Validation', 'Automatically verifies DOIs against the Crossref API.'],
			['arXiv Integration', 'Detects arXiv preprints and fetches updated metadata or official publication DOIs.'],
			['Dual Validation', 'Compares your local BibTeX data with partial API data to highlight conflicts.'],
			['Report Generation', 'Produces detailed validation reports.']
		]
	},
	DeepTimeSeries: {
		body: [
			'DeepTimeSeries provides a logical framework for designing and implementing various deep learning architectures specifically tailored for time series forecasting.',
			'The library targets intermediate-level users who need to develop deep learning models for time series prediction. It solves common challenges unique to time series data—variable-length sequences, encoding/decoding windows, multi-feature handling, and probabilistic forecasting—while its high-level API allows beginners to use pre-implemented models with minimal configuration.'
		],
		points: [
			['Modular Architecture', 'Clean separation between encoding, decoding, and prediction components'],
			[
				'Multiple Model Support',
				'Pre-implemented models including MLP, Dilated CNN, RNN variants (LSTM, GRU), and Transformer'
			],
			['Probabilistic Forecasting', 'Support for both deterministic and probabilistic predictions']
		]
	}
};
