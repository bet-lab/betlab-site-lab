// What the company's own site says, page by page: the works, the products, the book, the blog, the
// news, the culture and the company. Every fact here is taken from there as it stands; nothing is
// added. The words that frame them on this site (titles of sections, the lines under them) are in
// site/copy.ts.

export type Link = { label: string; href: string };

export type Work = {
	slug: string;
	/** As the company dates it, "YYYY.MM.DD". */
	date: string;
	kind: 'Papers';
	venue: string;
	title: string;
	line: string;
	/** What the company calls the text below: "Summary", or "Abstract" where it gives the paper's own. */
	summaryTitle: 'Summary' | 'Abstract';
	/** The summary, paragraph by paragraph. */
	summary: string[];
	/** Points listed under the summary. */
	points?: string[];
	authors: string;
	doi: string;
};

export const WORKS: Work[] = [
	{
		slug: 'pptl-building-energy',
		date: '2026.06.01',
		kind: 'Papers',
		venue: 'Applied Energy',
		title: 'Privacy-preserving transfer learning framework for building energy forecasting with fully anonymized data',
		line: 'A framework for transfer learning from fully anonymized time-series data alone. Across 89 real buildings it reduced median MSE by 27–31% while using only 0.51% of the communication required by federated learning.',
		summaryTitle: 'Abstract',
		summary: [
			'AI-driven forecasting offers a promising solution for optimal building energy control, yet is constrained by scarce labeled data and strict privacy regulations. While transfer learning (TL) can alleviate data scarcity by leveraging data from other buildings, conventional TL relies on metadata unavailable in fully anonymized datasets. We propose a Privacy-Preserving Transfer Learning (PPTL) framework that overcomes this deadlock by learning similarity directly from anonymized time-series dynamics.',
			'Using an unsupervised contrastive encoder, the framework maps each building’s dynamics to high-dimensional representation vectors learned solely from temporal patterns. Cosine distance between representations guides source selection to pretrain a lightweight forecaster, which is then fine-tuned on limited target data.',
			'Leave-one-out experiments on 89 real-world buildings validate that learned similarity strongly correlates with transfer performance: models pretrained on highly similar sources achieve median MSE reductions of 27–31%, peaking at 31% with optimal configurations, compared to target-only baselines. The framework improves forecasting in 99.2% of configurations (353 of 356), with only three instances showing marginal degradation (maximum 2.2%).'
		],
		authors:
			'Wonjun Choi (School of Architecture, Chonnam National University), Sangwon Lee (Dartwork), Max Langtry (University of Cambridge), Ruchi Choudhary (University of Cambridge)',
		doi: 'https://doi.org/10.1016/j.apenergy.2026.127600'
	},
	{
		slug: 'ts2vec-similarity',
		date: '2025.02.28',
		kind: 'Papers',
		venue: 'Korean J. Air-Cond. Refrig. Eng.',
		title: 'Representation vector-based time series similarity analysis using unsupervised contrastive learning time series encoder',
		line: 'Measures the similarity of building energy use patterns with TS2Vec representation vectors, toward automatic selection of source data for transfer learning.',
		summaryTitle: 'Summary',
		summary: [
			'Building-specific energy forecasting is held back by scarce data and high development cost. This study measures time-series similarity with TS2Vec, an unsupervised contrastive encoder, on anonymized electricity data from buildings in Cambridge, UK.',
			'By adjusting the time window used to extract representation vectors, the method finds highly similar data segments better than a plain average similarity. PCA and a moving-window cosine similarity make the similarity of complex multivariate series readable.'
		],
		points: [
			'Dynamic similarity captures the complexity of building energy use patterns.',
			'It can optimize transfer learning by automatically finding the most suitable source data.',
			'It opens the way to dynamic model selection and ensembles driven by how similarity changes over time.'
		],
		authors: 'Wonjun Choi, Sangwon Lee, Max Langtry, Ruchi Choudhary',
		doi: 'https://doi.org/10.6110/kjacr.2025.37.2.72'
	},
	{
		slug: 'ground-thermal-uncertainty',
		date: '2024.12.01',
		kind: 'Papers',
		venue: 'Applied Energy',
		title: 'Dynamic management of ground thermal response uncertainty through temporal analysis of parameter sensitivity',
		line: 'Managing the uncertainty of ground thermal response over time by analyzing how sensitive the response is to each parameter as the test progresses.',
		summaryTitle: 'Summary',
		summary: [
			'Managing the uncertainty of ground thermal response over time by analyzing how sensitive the response is to each parameter as the test progresses.'
		],
		authors: 'Euntak Shin, Yoonseong Kim, Young-Sang Kim, Sangwon Lee, Wonjun Choi',
		doi: 'https://doi.org/10.1016/j.apenergy.2024.124267'
	},
	{
		slug: 'interpretable-forecasting',
		date: '2023.10.01',
		kind: 'Papers',
		venue: 'Energy and Buildings',
		title: 'Interpretable deep learning model for load and temperature forecasting: Depending on encoding length, models may be cheating on wrong answers',
		line: 'An interpretable deep learning model for building load and temperature forecasting, showing that depending on encoding length a model can score well for the wrong reasons.',
		summaryTitle: 'Summary',
		summary: [
			'An interpretable forecasting model for building load and temperature — and the finding that, depending on encoding length, a model can reach good scores for the wrong reasons.'
		],
		authors: 'Wonjun Choi, Sangwon Lee (co-first authors)',
		doi: 'https://doi.org/10.1016/j.enbuild.2023.113410'
	},
	{
		slug: 'backfill-thermal-estimation',
		date: '2023.08.01',
		kind: 'Papers',
		venue: 'Case Studies in Thermal Engineering',
		title: 'Real-time probabilistic backfill thermal property estimation method enabling estimation convergence judgment',
		line: 'Real-time probabilistic estimation of backfill thermal properties for underground transmission lines and ground heat exchangers, with a convergence test that tells the field crew when the experiment can stop.',
		summaryTitle: 'Summary',
		summary: [
			'Backfill carries heat between an underground power line or ground heat exchanger and the surrounding soil, so its thermal properties cap the system’s maximum output. On-site construction makes those properties uncertain, and long transmission lines need tests at many locations — so tests must be both in situ and short.',
			'The method tracks how the estimated probability distribution of the thermal property changes over time and quantifies its uncertainty. By computing the Jensen–Shannon divergence between successive estimates, it judges convergence in real time, so the experiment can end as soon as the estimate has settled. It was tested on two backfill materials.'
		],
		authors: 'Wonjun Choi, Sangwon Lee, Ba Huu Dinh, Young-Sang Kim',
		doi: 'https://doi.org/10.1016/j.csite.2023.103108'
	},
	{
		slug: 'dl-forecasting-benchmark',
		date: '2023.06.01',
		kind: 'Papers',
		venue: 'Energy and Buildings',
		title: 'Performance evaluation of deep learning architectures for load and temperature forecasting under dataset size constraints and seasonality',
		line: 'A comparative evaluation of deep learning architectures for building load and temperature forecasting under limited data and seasonal change.',
		summaryTitle: 'Summary',
		summary: [
			'How well do deep learning architectures forecast building load and temperature when data is scarce and seasons change? A side-by-side evaluation under dataset-size limits and seasonality.'
		],
		authors: 'Wonjun Choi, Sangwon Lee (co-first authors)',
		doi: 'https://doi.org/10.1016/j.enbuild.2023.113027'
	}
];

export type Product = {
	slug: string;
	name: string;
	kind: 'Libraries' | 'Tools';
	status: 'active';
	license: string;
	line: string;
	stack: string[];
	links: Link[];
	/** The opening paragraphs. */
	intro: string[];
	/** The parts of the page, each a heading and its paragraphs (or a list). */
	parts: { title: string; text: string[]; list?: string[] }[];
	/** How to start, as the commands to type. */
	start: { text: string; code: string[] };
	licence: string;
};

export const PRODUCTS: Product[] = [
	{
		slug: 'limn',
		name: 'Limn',
		kind: 'Tools',
		status: 'active',
		license: 'AGPL-3.0',
		line: 'A LaTeX revision tool for people and agents: point at a spot in the PDF to reach the corresponding source line.',
		stack: ['Python', 'LaTeX', 'SyncTeX', 'PDF.js'],
		links: [{ label: 'GitHub', href: 'https://github.com/dartworklabs/limn' }],
		intro: [
			'Revising a LaTeX manuscript means going back and forth between the PDF and the source. A reviewer sees the problem on the page; whoever edits has to find the same spot in the .tex files. Limn closes that loop for people and agents alike: point at the spot in the PDF, and the note lands on the source line it came from.'
		],
		parts: [
			{
				title: 'How it works',
				text: [
					'Drag over a spot in the PDF and write what should change. Limn turns it into a pin: the .tex file and line range — recovered with SyncTeX and cross-checked against the text — plus your note.'
				]
			},
			{
				title: 'People and agents, one loop',
				text: [
					'Agents read the pins as a short work list (pins.md, about 35 tokens per pin instead of a 1,500-token screenshot), edit the source, and close each pin with what they changed. A person confirms — or replies with what is wrong, which sends the pin back. Co-authors on the same private network pin too, and every pin records who left it.'
				],
				list: [
					'A single Python server with no dependencies beyond the standard library, and a browser viewer that renders the PDF as vectors (bundled PDF.js)',
					'Several documents per manuscript as tabs — manuscript, response letter, view-only reviewer PDFs, figure documents',
					'Figure documents: for figures drawn by code, a drag names the element and the script lines that drew it',
					'Rebuilds on demand or when the upstream branch moves (--git-pull)',
					'Threads, questions, @mentions, assignees, review before done, and a diff view per pin',
					'One long-running instance per manuscript as a systemd user unit, shared with tailscale serve'
				]
			}
		],
		start: {
			text: 'Requires Python 3.10+, uv, a TeX distribution with SyncTeX (latexmk/pdflatex) and Poppler (pdftoppm, pdfinfo).',
			code: ['uv tool install git+https://github.com/dartworklabs/limn@v0.4.22', 'limn version']
		},
		licence: 'AGPL-3.0-only. Commercial licenses are available from Dartwork.'
	},
	{
		slug: 'dartwork-mpl',
		name: 'dartwork-mpl',
		kind: 'Libraries',
		status: 'active',
		license: 'MIT',
		line: 'A design system for matplotlib: tell your coding agent "draw it" and get a figure you can put straight into a report or paper.',
		stack: ['Python', 'matplotlib', 'OKLCH', 'Agent Skill'],
		links: [
			{ label: 'Docs', href: 'https://mpl.dartwork.io/' },
			{ label: 'GitHub', href: 'https://github.com/dartworklabs/dartwork-mpl' }
		],
		intro: [
			'Ask a coding agent for a chart and you usually get matplotlib’s defaults back. Labels collide, the legend sits on the data, and the colors are the same blue and orange as every other document. Someone still has to fix it by hand.',
			'dartwork-mpl gives the agent a design system, the craft of drawing a chart, and a tool to check its own work. Say “plot this data” and you get a figure you can put straight into a report or paper.'
		],
		parts: [
			{
				title: 'The point comes first',
				text: [
					'A good-looking chart and a readable chart are different things. The dartwork-mpl skill teaches the agent how to compose a figure, and colors and fonts are only part of that. The title states the conclusion. The series the chart is about keeps its color while the others step back to gray. Names sit at the ends of the lines, so there is no legend to look up.'
				]
			},
			{
				title: 'The agent checks its own figure',
				text: [
					'An agent can look at the chart it drew, but when an obvious defect can be detected in code, fixing it is faster. dm.check reviews the finished chart, finds overlapping text, clipped labels, and legends covering data, and says how to fix each one. The agent revises the chart from that list, which cuts down the repeated rounds of correction.'
				]
			},
			{
				title: 'Korean figures work from the start',
				text: [
					'Korean text never turns into empty boxes, because Korean typefaces ship inside the package and nothing needs installing. Pick a Korean preset and the axis ticks switch to 만 and 억 units, gains turn red, and losses turn blue, which is the convention Korean reports use.'
				]
			},
			{
				title: 'Colors you don’t have to pick',
				text: [
					'The palette has 20 families of 10 steps each. Every family steps from light to dark at an even pace, so the steps of a single family are enough to show order and emphasis. The agent calls colors by name, such as dc.teal6, and does not invent hex codes. There are also 43 colormaps for ordered, diverging, and cyclic values.'
				]
			},
			{
				title: 'Sized for where it will be printed',
				text: [
					'If the journal column is 8.5 cm wide, the figure is drawn 8.5 cm wide. Size is set by the printed width, not in inches, so nothing has to be scaled after it goes into the document and the text never ends up larger or smaller than the body. Font sizes and line widths come from seven presets for papers, reports, slides, posters, and the web.'
				]
			},
			{
				title: 'From bar charts to 3D surfaces',
				text: [
					'The gallery has 43 examples by chart type, each with its code. Every one of them is drawn with dartwork-mpl.'
				]
			}
		],
		start: {
			text: 'The second line installs the skill that Claude Code and Codex read into your project. After that, ask your agent to draw.',
			code: ['uv add dartwork-mpl', 'uv run dartwork-mpl install']
		},
		licence: 'MIT.'
	}
];

export type Chapter = { slug: string; number?: string; title: string };
export type Book = {
	slug: string;
	title: string;
	line: string;
	by: string;
	/** The date of the latest chapter, "YYYY.MM.DD". */
	updated: string;
	intro: Chapter;
	parts: { title: string; chapters: Chapter[] }[];
};

export const BOOKS: Book[] = [
	{
		slug: 'agentic-programming-patterns',
		title: 'Patterns for Agentic Programming',
		line: 'The design problems that remain even when agents write flawless code',
		by: 'Sangwon Lee · Dartwork',
		updated: '2026.11.28',
		intro: { slug: 'introduction', title: 'Introduction' },
		parts: [
			{
				title: '1. Make illegal states unrepresentable',
				chapters: [
					{ slug: 'state-and-fields', number: '1-1', title: 'Give each state a type that holds the data it needs' },
					{ slug: 'track-and-position', number: '1-2', title: 'Put fields that depend on each other in one immutable type' },
					{ slug: 'transition-signatures', number: '1-3', title: 'Give transition functions specific state types for parameters and returns' },
					{ slug: 'remove-current-track', number: '1-4', title: 'Replace the state value instead of mutating its fields' },
					{ slug: 'request-and-refusal', number: '1-5', title: 'Return each rejection reason as its own type in a union' },
					{ slug: 'collection-invariants', number: '1-6', title: 'Check collection-wide invariants in an immutable collection’s constructor' },
					{ slug: 'exhaustive-state-handling', number: '1-7', title: 'Give every state in the union its own explicit branch' },
					{ slug: 'functional-tests-and-structural-rules', number: '1-8', title: 'Check separately for constructs that bypass type guarantees' }
				]
			},
			{
				title: '2. Parse, don’t validate',
				chapters: [
					{ slug: 'non-empty-list-by-parsing', number: '2-1', title: 'Return a checked value in a type that guarantees what was checked' },
					{ slug: 'temperature-unit-by-type', number: '2-2', title: 'Convert numbers with units to unit types in the input parser' },
					{ slug: 'accumulate-line-problems', number: '2-3', title: 'Collect errors from independent fields and return them together' },
					{ slug: 'reject-ambiguous-date', number: '2-4', title: 'Reject ambiguous input instead of guessing' },
					{ slug: 'limit-unit-construction-to-parser', number: '2-5', title: 'Create values with input guarantees only in the parser module' }
				]
			},
			{
				title: '3. Keep decisions pure and push I/O to the edges',
				chapters: [
					{ slug: 'rules-take-loaded-values', number: '3-1', title: 'Put domain rules in functions that take loaded values and return results' },
					{ slug: 'read-clock-and-random-once-at-intake', number: '3-2', title: 'Read the clock and random numbers once at intake, and record them' },
					{ slug: 'return-what-to-read-next', number: '3-3', title: 'Core functions return a request for a value instead of reading it' },
					{ slug: 'pass-values-not-lazy-objects', number: '3-4', title: 'Pass the core values, not objects that query on attribute access' },
					{ slug: 'collect-decisions-before-applying', number: '3-5', title: 'Make every decision before performing any write' },
					{ slug: 'check-core-parameter-types', number: '3-6', title: 'Check core functions’ parameter and return types against an allowlist' },
					{ slug: 'no-primitives-or-discriminators-in-core', number: '3-7', title: 'Keep primitives and types with discriminator fields out of core function signatures' }
				]
			}
		]
	}
];

export const chaptersOf = (book: Book) => [book.intro, ...book.parts.flatMap((p) => p.chapters)];

export type Post = {
	slug: string;
	date: string;
	author: string;
	title: string;
	line: string;
	tags: string[];
};

export const POSTS: Post[] = [
	{
		slug: 'agent-skills-mental-model',
		date: '2026.12.12',
		author: 'Sangwon Lee',
		title: 'Programs Written in Natural Language: Designing and Operating Agent Skills',
		line: 'How to structure, phrase, route, and maintain agent skills as evolving natural-language programs, illustrated through a running report-writing example.',
		tags: ['AI', 'Agents', 'Skills', 'Design']
	},
	{
		slug: 'a-mental-model-for-clear-writing',
		date: '2026.12.11',
		author: 'Sangwon Lee',
		title: 'Seven Principles for Structuring Clear Scientific Writing',
		line: 'Why two pieces of scientific writing covering the same subject can feel worlds apart to read, and seven reader-centered structural principles ordered from document architecture down to sentences and tables.',
		tags: ['Writing', 'Scientific Writing']
	},
	{
		slug: 'human-bottleneck-in-token-compounding',
		date: '2026.11.29',
		author: 'Sangwon Lee',
		title: 'The Human-in-the-Loop Bottleneck in Token Compounding',
		line: 'A mathematical analysis of why turning agent compute into revenue to purchase more tokens rarely compounds in practice, and the exact condition under which spending more on tokens to reduce human involvement increases profit.',
		tags: ['AI', 'Strategy', 'Modeling']
	}
];

export type NewsItem = {
	slug: string;
	date: string;
	/** Where it comes from, as the company labels it. */
	source: string;
	title: string;
	line: string;
	parts: { title: string; text: string[]; list?: string[] }[];
	links: Link[];
	/** The work the news is about, by its address under works/. */
	work?: string;
};

export const NEWS: NewsItem[] = [
	{
		slug: 'pptl-applied-energy',
		date: '2026.06.01',
		source: 'Applied Energy',
		title: 'Transfer Learning Paper Published in Applied Energy',
		line: 'Our paper on privacy-preserving transfer learning for building energy forecasting, written with Chonnam National University and the University of Cambridge, was published in Applied Energy.',
		parts: [
			{
				title: 'Published',
				text: [
					'Privacy-preserving transfer learning framework for building energy forecasting with fully anonymized data was published in Applied Energy in June 2026.',
					'Authors: Wonjun Choi (Chonnam National University), Sangwon Lee (Dartwork), Max Langtry and Ruchi Choudhary (University of Cambridge). Wonjun Choi and Sangwon Lee are co-first authors.'
				]
			},
			{
				title: 'What it does',
				text: [
					'Transfer learning helps a building with little data borrow from other buildings — but choosing which buildings to borrow from usually needs metadata such as building type and size, which anonymized data does not have. The framework learns similarity directly from anonymized time series and uses it to pick sources.',
					'Across 89 real-world buildings it reduced median forecasting error (MSE) by 27–31% and improved results in 99.2% of 356 transfer configurations, while needing only 0.51% of the communication bandwidth of federated learning.'
				]
			}
		],
		links: [{ label: 'Paper (DOI)', href: 'https://doi.org/10.1016/j.apenergy.2026.127600' }],
		work: 'pptl-building-energy'
	},
	{
		slug: 'dartwork-founding',
		date: '2026.02.05',
		source: 'Dartwork Official',
		title: 'Dartwork Founded — Engineering as Art',
		line: 'Dartwork, an AI software development and engineering R&D company, was officially founded in February 2026.',
		parts: [
			{
				title: 'A New Beginning',
				text: [
					'In February 2026, Dartwork was officially founded.',
					'Under the vision of “Engineering as Art,” we are a technology startup focused on AI software development and engineering research & development (R&D).'
				]
			},
			{
				title: 'Why Dartwork?',
				text: [
					'The name Dartwork comes from d’artwork (the artwork) or data artwork. It reflects our belief that working with data and technology should produce results as beautiful and refined as a work of art.'
				]
			},
			{
				title: 'Business Areas',
				text: ['Dartwork operates along two core pillars:'],
				list: [
					'AI Software Development — Custom solutions powered by deep learning, reinforcement learning, and NLP',
					'Engineering R&D Services — Developing tailored numerical analysis algorithms and programs for real-world industrial domains'
				]
			},
			{
				title: 'Looking Ahead',
				text: [
					'We may be a small team, but we start with a firm commitment to solving real-world industrial problems through technology. Stay tuned for what’s next.'
				]
			}
		],
		links: []
	}
];

export const ABOUT = {
	lede: 'We research, build, and deliver. Contract research in engineering and science.',
	mission: 'We turn research conclusions into systems that run in the field.',
	how: 'We study and refine the procedure of doing research with AI, and apply it to client work.',
	what: [
		{
			title: 'Research',
			text: 'We take problems that are not yet defined and start by deciding what to solve. We carry the work from hypothesis through experiment and computation to a conclusion, including joint research with universities and research institutes.'
		},
		{
			title: 'Systems',
			text: 'We turn research conclusions into software and systems that run in the field. Whether that is a predictive model, an AI agent or a numerical program depends on the problem.'
		},
		{
			title: 'Solutions',
			text: 'Methods we have used across many projects become services, libraries and tools. Some are open source.'
		}
	],
	leader: {
		role: 'Founder & CEO',
		name: 'Sangwon Lee',
		bio: 'Sangwon Lee holds a Ph.D. in Chemical and Biomolecular Engineering from KAIST. Starting from computational science and numerical analysis, he has applied deep learning to scientific research since 2016. In industry, he automated experimental data analysis and built AI models and agents for research. He founded Dartwork in 2026 to do contract research that goes from defining the problem to building systems that run in the field.',
		links: [{ label: 'Google Scholar', href: 'https://scholar.google.com/citations?user=-TInzSAAAAAJ' }]
	},
	history: [
		{
			when: '2026.02',
			what: ['Dartwork Co., Ltd. founded', 'AI software development services launched', 'Engineering R&D services launched']
		},
		{ when: '2023', what: ['Research started as Dartwork'] }
	]
} as const;

export const CAREERS = {
	lede: 'We welcome people who want to work with us. There are currently no open positions.',
	culture: [
		{ title: 'Autonomy & Responsibility', text: 'We set our own schedules and methods, and take responsibility for the results.' },
		{ title: 'Technical Excellence', text: 'We examine the alternatives thoroughly and do not lower our quality standards.' },
		{ title: 'Open Collaboration', text: 'We share ideas freely regardless of role or seniority and solve problems together.' }
	],
	email: 'careers@dartwork.io',
	note: 'For questions about careers, please contact us at the email below.'
} as const;

export const COMPANY = {
	contactLede: 'Business inquiries. Projects, partnerships, investment.',
	office: 'Seoul, South Korea',
	legal: 'Dartwork Co., Ltd.',
	ceo: 'CEO Sangwon Lee',
	registration: 'Business Registration No. 892-81-03744'
} as const;
