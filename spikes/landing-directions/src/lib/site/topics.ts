// The lab's research areas: the list the menu, the landing's card row, the research page and each
// area's own page read. Adding an area here adds it everywhere; no layout depends on the count.
import { works, type Work } from './works.js';

export type Lang = 'en' | 'ko';
export type Text = Record<Lang, string>;
export type TopicId = 'probabilistic' | 'ai' | 'exergy' | 'renewable' | 'environment';

export type Topic = {
	id: TopicId;
	/** The address under /research/. */
	slug: string;
	/** Names stay in English on both language versions, like the menu. */
	name: string;
	/** One sentence under the name. */
	about: Text;
	/** The opening paragraph of the area's page. */
	lead: Text;
	/** The hue its surfaces and drawing take. */
	hue: number;
	/** Which publications belong to it, read from their titles. */
	match: RegExp;
};

export const topics: Topic[] = [
	{
		id: 'probabilistic',
		slug: 'probabilistic-decision-making',
		name: 'Probabilistic decision making',
		about: { en: 'Design, control, and retrofit under uncertainty', ko: '불확실성 아래의 설계 · 제어 · 리트로핏' },
		lead: {
			en: 'Design and operation rest on quantities no one knows exactly: the ground, the weather, the people inside. We put numbers on that uncertainty and carry it through to the decision.',
			ko: '설계와 운영은 누구도 정확히 알지 못하는 값에 기댑니다. 지반, 날씨, 그리고 안에 있는 사람. 그 불확실성을 수로 나타내고 의사결정까지 이어 갑니다.'
		},
		hue: 262,
		match: /bayesian|probabilistic|uncertainty|sensitivity analysis|stochastic/i
	},
	{
		id: 'ai',
		slug: 'ai-driven-forecasting-and-control',
		name: 'AI-driven forecasting and control',
		about: { en: 'Predict how buildings use energy, then act on it', ko: '건물의 에너지 사용을 예측하고, 그 예측으로 운전합니다' },
		lead: {
			en: 'Forecasting models that learn how buildings use energy and carry over from one building to the next, and controllers that act on what they forecast.',
			ko: '건물이 에너지를 쓰는 방식을 배우고 다른 건물로 옮겨 쓸 수 있는 예측 모델, 그리고 그 예측으로 움직이는 제어기를 만듭니다.'
		},
		hue: 214,
		match: /deep learning|machine learning|neural network|artificial intelligence|\bAI\b|transfer learning|contrastive|\bANN\b|model predictive control|forecasting/i
	},
	{
		id: 'exergy',
		slug: 'exergy-analysis',
		name: 'Exergy analysis',
		about: { en: 'From components to buildings to cities', ko: '기기에서 건물, 도시까지' },
		lead: {
			en: 'Energy is conserved; its usefulness is not. Exergy analysis shows where a system consumes the potential of energy, and how much.',
			ko: '에너지는 보존되지만 그 쓸모는 보존되지 않습니다. 엑서지 해석은 시스템이 에너지의 쓸모를 어디에서 얼마나 소비하는지 보여 줍니다.'
		},
		hue: 12,
		match: /exerg/i
	},
	{
		id: 'renewable',
		slug: 'renewable-energy-systems',
		name: 'Renewable energy systems',
		about: { en: 'Geothermal, heat pumps, and complementary networks', ko: '지열, 히트펌프, 그리고 서로 보완하는 네트워크' },
		lead: {
			en: 'Shallow geothermal systems, heat pumps, and thermal storage, tested in the field and designed to work as one network.',
			ko: '천부 지열 시스템, 히트펌프, 축열을 현장에서 시험하고 하나의 네트워크로 작동하도록 설계합니다.'
		},
		hue: 38,
		match: /renewable energy|geothermal|ground|borehole|thermal response test|thermal performance|TPRT|heat pump|backfill|heat source|thermal energy storage/i
	},
	{
		id: 'environment',
		slug: 'indoor-and-urban-environment',
		name: 'Indoor and urban environment',
		about: { en: 'Comfort, ventilation, and wind in and around buildings', ko: '건물 안팎의 쾌적, 환기, 바람' },
		lead: {
			en: 'How heat, air, and wind reach people in rooms and on streets, and what that means for their comfort.',
			ko: '열과 공기, 바람이 실내와 거리의 사람에게 어떻게 닿는지, 그리고 그것이 쾌적에 어떤 뜻인지 연구합니다.'
		},
		hue: 176,
		match: /thermal satisfaction|thermally satisfied|PMV|comfort|occupant-centric|ventilation|wind|double[- ]skin|mist|envelopes?\b/i
	}
];

export const topicBySlug = (slug: string) => topics.find((t) => t.slug === slug);

/** The areas a publication belongs to (a title can fall in more than one). */
export const topicsOf = (w: Work): TopicId[] => topics.filter((t) => t.match.test(w.title)).map((t) => t.id);

/** Every publication, newest year first. The record lists journal papers, then conference papers,
 *  then other writing, each newest first; within a year that order is kept. */
export const recent: Work[] = [...works].sort((a, b) => b.year - a.year);

/** The areas each open-source tool is listed under. Sorted for this study, like the publications
 *  above: the repositories do not name an area themselves. A tool left out belongs to none. */
const toolAreas = new Map<string, TopicId[]>([
	['TMHP', ['renewable']],
	['DeepTimeSeries', ['ai']],
	['enex-analysis-engine', ['exergy']],
	['PPTL', ['ai']],
	['ceit', ['ai']]
]);
export const areasOfTool = (name: string): TopicId[] => toolAreas.get(name) ?? [];

/** An area's publications, newest year first. */
export const worksOf = (id: TopicId): Work[] => {
	const t = topics.find((x) => x.id === id)!;
	return recent.filter((w) => t.match.test(w.title));
};
