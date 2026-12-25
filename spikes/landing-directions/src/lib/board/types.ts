// Shared vocabulary of the board: every study built so far is broken into elements (one scene or
// effect each) so the owner can point at one, sort it, rate it and ask for it elsewhere.
// Element text lives here in the repo; the owner's choices are runtime state kept by the preview
// server outside the repo (see serve/serve.mjs, /api/board).

/** What the element does on a page. */
export type Role = 'hero' | 'figure' | 'transition' | 'section' | 'list' | 'closing' | 'nav';
/** The visual device that carries it. An element may use more than one. */
export type Device =
	| 'dots'
	| 'lines'
	| 'lens'
	| 'wire3d'
	| 'video'
	| 'photo'
	| 'chart'
	| 'type'
	| 'layout';
/**
 * The research theme it speaks about, if any. Each project names its own (its BoardProject's
 * `themes`): betlab network · uncertainty · ml · exergy; dartwork molecular · heat · uncertainty
 * (probabilistic forecasting) · ml · control; gr-cnu the site's sections, course · notice · feed, and the city's problems the landings open with.
 */
export type Topic = 'network' | 'uncertainty' | 'ml' | 'exergy' | 'molecular' | 'heat' | 'control' | 'course' | 'notice' | 'feed' | 'problem' | 'general';

export type BoardElement = {
	/** Slug of the study the element lives in (a route of this spike). */
	study: string;
	/** Order inside the study, from 1, top of the page first. Stable: never renumber. */
	n: number;
	/** Short Korean name, a noun phrase the owner can say aloud. */
	title: string;
	/** One or two Korean sentences: what is on screen, what moves, and what triggers it. */
	what: string;
	role: Role;
	device: Device[];
	topic: Topic;
	/** Representative scroll position on desktop, in viewport heights (1440×900). */
	at: number;
	/** Scroll range over which the element plays, in viewport heights. */
	span?: [number, number];
	/** Representative scroll position on the phone layout (390×844), when it differs. */
	phoneAt?: number;
	/**
	 * Scroll range on the phone layout, when it is not `span` moved to `phoneAt` (a phone layout that
	 * stacks what the desktop pins runs at another pace).
	 */
	phoneSpan?: [number, number];
};

export const roleKo: Record<Role, string> = {
	hero: '여는 장면',
	figure: '주제 그림',
	transition: '전환',
	section: '구역 구성',
	list: '목록',
	closing: '마무리',
	nav: '내비'
};

export const deviceKo: Record<Device, string> = {
	dots: '점',
	lines: '선',
	lens: '렌즈',
	wire3d: '3D 선',
	video: '영상',
	photo: '사진',
	chart: '도표',
	type: '글자',
	layout: '배치'
};

export const topicKo: Record<Topic, string> = {
	network: '네트워크',
	uncertainty: '불확실성',
	ml: 'ML',
	exergy: '엑서지',
	molecular: '분자 화학',
	heat: '열역학·열전달',
	control: '모델예측제어',
	course: '과정 소개',
	notice: '공지·뉴스',
	feed: '활동',
	problem: '도시 건물의 문제',
	general: '공통'
};

/** Where the owner wants a study or an element to go. */
export type Bucket = 'landing' | 'element' | 'drop' | 'undecided';
/** In the order they are offered (the keys 1 to 4). */
export const buckets: Bucket[] = ['landing', 'element', 'drop', 'undecided'];
/** What they are called, everywhere: on the screen, in the text the board copies out, and in conversation. */
export const bucketKo: Record<Bucket, string> = {
	landing: '랜딩',
	element: '부품',
	drop: '버림',
	undecided: '보류'
};
/** …and what is in none of them. */
export const unsortedKo = '미분류';

/** One-tap reasons attached to a like or a dislike. */
export const likeReasons = ['임팩트', '매끄러움', '세련됨', '새로움', '실사가 좋음'] as const;
export const dislikeReasons = [
	'촌스러움',
	'과함',
	'밋밋함',
	'느림·김',
	'내용에 묶임',
	'취향 아님'
] as const;

export type ItemState = {
	bucket?: Bucket;
	/** 1 like, -1 dislike, 0 or absent neutral. */
	like?: -1 | 0 | 1;
	reasons?: string[];
	note?: string;
	/** ISO time of the last change. */
	t?: string;
	/**
	 * ISO time the bucket was last chosen (or cleared) on the board. A like or a note changes `t`
	 * but not this, so a verdict given in conversation can be weighed against the bucket alone.
	 * An empty string: chosen on the board at a time that is not known (before any verdict).
	 */
	bt?: string;
};

export type BoardRequest = {
	id: string;
	t: string;
	/** Element ids ("<study>:<n>") or study ids ("<study>") the request points at. */
	targets: string[];
	text: string;
	status: 'open' | 'doing' | 'done';
	/** Answer written by the assistant. */
	reply?: string;
};

export const requestKo: Record<BoardRequest['status'], string> = { open: '대기', doing: '진행 중', done: '완료' };

export type TasteVerdict = { verdict?: 'yes' | 'no' | 'edit'; text?: string; t?: string };

/** Whoever decided one thing about a study or an element. */
export type Hand = {
	/** As they are called on the screen; absent where that is not known. */
	name?: string;
	/** Decided in conversation and written down from there, not pressed on a page. */
	said?: true;
	/** Nobody can be named for it, and that is to be said: it stands under somebody's name (once in hands.ts). */
	unknown?: true;
	/** ISO time it was decided, or the day alone ("2026-12-03") where no more is known. */
	t?: string;
};
/** The hands on the parts of an entry a person decides on. */
export type Hands = { bucket?: Hand; like?: Hand; reasons?: Hand; note?: Hand };

export type BoardState = {
	v: 1;
	rev: number;
	/** Keyed by element id "<study>:<n>" or study id "<study>". */
	items: Record<string, ItemState>;
	requests: BoardRequest[];
	/** Keyed by taste statement id; ids starting with "own-" are statements the owner added. */
	taste: Record<string, TasteVerdict>;
	/** Who decided what `items` holds, as the server reads it out of the board's history (serve/who.mjs). Part of its
	 * answers only: nothing of it is saved with the board, and a board kept in the browser has none. */
	who?: Record<string, Hands>;
	/** How the server calls whoever asked, with `who`. */
	me?: string;
};

export const elementId = (e: Pick<BoardElement, 'study' | 'n'>) => `${e.study}:${e.n}`;
/** Handle shown on cards and used in chat, e.g. label "S1 v3" and n 2 give "S1v3-2". */
export const handleOf = (label: string, n: number) => `${label.replace(/\s+/g, '')}-${n}`;
