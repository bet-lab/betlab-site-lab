// The board as Markdown a person (or the assistant in chat) can read: buckets with handles,
// whoever decided and when, notes, requests and the taste verdicts.
import { dayKo, saidOf } from './families.js';
import { targetLabel } from './flow.js';
import { byline, once } from './hands.js';
import { boardElements, project, studies, studyBySlug, targetGone, type Study } from './studies.js';
import { bucketKo, buckets, requestKo, unsortedKo, type BoardState, type Hand, type Hands, type ItemState } from './types.js';
import { localStamp } from './when.js';

const verdictKo = { yes: '맞음', no: '아님', edit: '고쳐 씀' } as const;

const oneLine = (s: string) => s.replace(/\s*\n\s*/g, ' / ').trim();
/** What a study is called where it is pointed at: "E1v3". */
const handleOf = (s: Study) => s.label.replace(/\s+/g, '');

/** " [하나 · 12월 9일]" after what they decided, or nothing where it is not known. */
const by = (hand?: Hand) => (byline(hand) ? ` [${byline(hand)}]` : '');

function line(handle: string, title: string, it: ItemState, hands: Hands): string {
	const who = once(hands);
	const parts = [`- **${handle}** ${title}${by(who.bucket)}`];
	if (it.like) {
		// Signed before its reasons, which go on from it. (With no space between them the two brackets are a link.)
		const signed = by(who.like);
		const r = it.reasons?.length ? `${signed && ' '}(${it.reasons.join(', ')}${by(who.reasons)})` : '';
		parts.push(`${it.like > 0 ? '좋아요' : '싫어요'}${signed}${r}`);
	}
	if (it.note?.trim()) parts.push(`메모${by(who.note)}: ${oneLine(it.note)}`);
	return parts.join(' — ');
}

export function boardMarkdown(state: BoardState, item: (id: string) => ItemState, hands: (id: string) => Hands): string {
	const out: string[] = [];
	const date = localStamp(new Date()).slice(0, 10);
	out.push(`# ${project.name} 보드 (${date}, rev ${state.rev})`, '');
	out.push('[ ] 안은 바로 앞의 것을 정한 사람과 날이다. 없으면 그 줄의 앞에 적힌 사람과 날이 그대로 이어진다(평가의 이유는 사람만 같고 날은 다를 수 있다). 이름 없이 날만 있으면 그것 하나의 날이다. 「대화에서」는 대화에서 정한 것을 옮겨 적은 것이다.', '');
	const settled = project.settled && studyBySlug.get(project.settled.slug);
	if (settled) out.push(`정한 시안: **${handleOf(settled)}** ${saidOf(project, settled.slug)} [${dayKo(project.settled!.on)}]`, '');

	const section = <T>(
		title: string,
		list: T[],
		idOf: (x: T) => string,
		show: (x: T) => [string, string]
	) => {
		out.push(`## ${title}`, '');
		for (const b of [...buckets, undefined]) {
			const rows = list.filter((x) => item(idOf(x)).bucket === b);
			if (rows.length === 0) continue;
			out.push(`### ${b ? bucketKo[b] : unsortedKo} (${rows.length})`);
			if (!b) {
				// Unsorted ones: handles only, plus any that still carry a like or a note.
				out.push(rows.map((x) => show(x)[0]).join(', '));
				for (const x of rows) {
					const it = item(idOf(x));
					if (it.like || it.note?.trim()) out.push(line(...show(x), it, hands(idOf(x))));
				}
			} else {
				for (const x of rows) out.push(line(...show(x), item(idOf(x)), hands(idOf(x))));
			}
			out.push('');
		}
	};

	section(
		'시안',
		studies,
		(s) => s.slug,
		(s) => [handleOf(s), saidOf(project, s.slug)]
	);
	section(
		'요소',
		boardElements,
		(e) => e.id,
		(e) => [e.handle, e.title]
	);

	out.push('## 요청', '');
	if (state.requests.length === 0) out.push('(없음)');
	for (const r of state.requests) {
		const targets = r.targets.map((id) => `${targetLabel(id)}${targetGone(id) ? '(보드에 없는 이름)' : ''}`).join(', ');
		out.push(`- [${requestKo[r.status]}] ${r.id}${targets ? ` (${targets})` : ''}: ${oneLine(r.text)}`);
		if (r.reply?.trim()) out.push(`  - 답: ${oneLine(r.reply)}`);
	}
	out.push('');

	out.push('## 취향 문장', '');
	for (const s of project.taste) {
		const v = state.taste[s.id];
		const mark = v?.verdict ? verdictKo[v.verdict] : '판정 없음';
		out.push(`- [${mark}] ${s.id} ${s.text}${s.basis === 'guess' ? ' (추정)' : ''}`);
		if (v?.verdict === 'edit' && v.text?.trim()) out.push(`  - 고쳐 쓴 문장: ${oneLine(v.text)}`);
	}
	const own = Object.entries(state.taste).filter(([k]) => k.startsWith('own-'));
	if (own.length) {
		out.push('', '### 내가 더한 문장');
		for (const [k, v] of own) out.push(`- ${k} ${oneLine(v.text ?? '')}`);
	}
	return out.join('\n') + '\n';
}
