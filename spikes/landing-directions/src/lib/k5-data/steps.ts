// Copy for the K5 stage. Every sentence is a copy proposal, not a factual claim. Topic titles come
// from content.ts. Step order is a process (measure → operate), not a clock.
import { topics, type TopicId } from '#lib/content.js';

export type Step = {
	key: string;
	rail: string;
	/** Big sentence; words light up with scroll. */
	line: string;
	/** Smaller supporting line. */
	sub: string;
	topic?: TopicId;
	/** Where the text block sits while the dots take the rest of the screen. */
	place: 'hero' | 'mid-left' | 'bottom' | 'left' | 'top-left' | 'top-right' | 'top-center';
};

export const topicTitle = (id: TopicId) => topics.find((t) => t.id === id)?.en ?? id;

export const steps: Step[] = [
	{
		key: 'hero',
		rail: '',
		line: 'betlab makes buildings, cities and energy systems work better with data science, Bayesian statistics and AI.',
		sub: '',
		place: 'hero'
	},
	{
		key: 'measure',
		rail: 'Measure',
		line: 'Every building is already measuring itself.',
		sub: 'Temperatures, flows, loads, weather. Thousands of scattered readings.',
		place: 'mid-left'
	},
	{
		key: 'align',
		rail: 'Align',
		line: 'Readings line up into signals.',
		sub: 'Cleaned, aligned and comparable across sensors, systems and sites.',
		place: 'bottom'
	},
	{
		key: 'distribute',
		rail: 'Distribute',
		line: 'A forecast is a distribution, not a number.',
		sub: 'Bayesian models keep the spread honest, so a design or a control decision carries its own uncertainty.',
		topic: 'probabilistic',
		place: 'left'
	},
	{
		key: 'predict',
		rail: 'Predict',
		line: 'Models learn in one building and carry it to the next.',
		sub: 'Forecasts widen into a fan; controllers act on them. What a model learns can transfer between buildings.',
		topic: 'ml',
		place: 'top-left'
	},
	{
		key: 'connect',
		rail: 'Connect',
		line: 'Buildings, plants and the ground become one network.',
		sub: 'Heat pumps, ground heat exchangers and solar, designed and controlled together.',
		topic: 'network',
		place: 'top-right'
	},
	{
		key: 'qualify',
		rail: 'Qualify',
		line: 'Follow the flow and the quality of energy falls.',
		sub: 'Exergy shows where useful work is lost, not only how much energy moved.',
		topic: 'exergy',
		place: 'top-left'
	},
	{
		key: 'operate',
		rail: 'Operate',
		line: 'Then the system runs calmer.',
		sub: 'Data, turned into a decision: a steadier way to design and run buildings.',
		place: 'top-center'
	}
];
