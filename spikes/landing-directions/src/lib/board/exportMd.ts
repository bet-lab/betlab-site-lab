// The board as Markdown a person (or the assistant in chat) can read: buckets with handles,
// notes, requests and the taste verdicts.
import { boardElements, handleForId, project, studies } from './studies.js';
import { bucketKo, type Bucket, type BoardState, type ItemState } from './types.js';
import { localStamp } from './when.js';

const buckets: Bucket[] = ['landing', 'element', 'drop', 'undecided'];
const statusKo = { open: '대기', doing: '진행', done: '완료' } as const;
const verdictKo = { yes: '맞음', no: '아님', edit: '고쳐 씀' } as const;

const oneLine = (s: string) => s.replace(/\s*\n\s*/g, ' / ').trim();

function line(handle: string, title: string, it: ItemState): string {
	const parts = [`- **${handle}** ${title}`];
	if (it.like) {
		const r = it.reasons?.length ? `(${it.reasons.join(', ')})` : '';
		parts.push(`${it.like > 0 ? '좋아요' : '싫어요'}${r}`);
	}
	if (it.note?.trim()) parts.push(`메모: ${oneLine(it.note)}`);
	return parts.join(' — ');
}

export function boardMarkdown(state: BoardState, item: (id: string) => ItemState): string {
	const out: string[] = [];
	const date = localStamp(new Date()).slice(0, 10);
	out.push(`# ${project.name} 보드 (${date}, rev ${state.rev})`, '');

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
			out.push(`### ${b ? bucketKo[b] : '안 고름'} (${rows.length})`);
			if (!b) {
				// Unsorted ones: handles only, plus any that still carry a like or a note.
				out.push(rows.map((x) => show(x)[0]).join(', '));
				for (const x of rows) {
					const it = item(idOf(x));
					if (it.like || it.note?.trim()) out.push(line(...show(x), it));
				}
			} else {
				for (const x of rows) out.push(line(...show(x), item(idOf(x))));
			}
			out.push('');
		}
	};

	section(
		'시안',
		studies,
		(s) => s.slug,
		(s) => [s.label.replace(/\s+/g, ''), s.nameKo]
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
		const targets = r.targets.map(handleForId).join(', ');
		out.push(`- [${statusKo[r.status]}] ${r.id}${targets ? ` (${targets})` : ''}: ${oneLine(r.text)}`);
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
