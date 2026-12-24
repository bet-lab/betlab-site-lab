// A study in words, for whoever opens an address of its board without a browser (an agent handed a copied line, above
// all): what it is, where its page, its recording and its code are, and its scenes under the names the board copies. The
// build writes one beside the board (…/board/text/<slug>.md) and serve/words.mjs answers with it.
import { elementsOf } from '../board-v6/flow.js';
import { elementNamed, sceneNamed, type Named } from '../board-v6/named.js';
import { beginsAt, lengthOf, scenesOf } from '../compare/scenes.js';
import { isRouted } from './data.js';
import { dayKo, familiesOf, studyName } from './families.js';
import { elementById, handleForId, project, type BoardEl } from './studies.js';

const REPO = 'https://github.com/bet-lab/betlab-site-lab';
/** The records of what a study's pictures are, by its address ("sites/betlab/e1-points"): not every study has one beside them. */
const records = new Set(Object.keys(import.meta.glob('/static/*/*/*/MEDIA.md')).map((p) => p.split('/').slice(2, 5).join('/')));

/** How far down the page, in screens and in the pixels of a 1440×900 window. */
const down = (at: number) => `${at.toFixed(2)}(${Math.round(at * 900)}px)`;
/** What of its address says which scene it is: `sel=e1-points-v3:5`, `at=5.65`. */
const asked = ({ href }: Named) => {
	const q = new URLSearchParams(href.slice(1));
	return q.has('sel') ? `sel=${q.get('sel')}` : `at=${q.get('at')}`;
};

/** A study of the project on screen. */
export function studyMarkdown(slug: string): string {
	const f = familiesOf(project).find((f) => f.versions.some((v) => v.slug === slug));
	const v = f?.versions.find((v) => v.slug === slug);
	if (!f || !v) throw new Error(`no study "${slug}" on ${project.id}'s board`);
	const own = `${project.kind}/${project.id}`;
	const code = project.id === 'betlab' ? slug : `${project.id}/${slug}`;
	const of = (x: { label: string; slug: string }) => `${x.label}(\`${x.slug}\`)`;

	const out = [
		`# ${studyName(project, slug)} — ${project.name} 홈페이지 시안`,
		'',
		v.story || v.line,
		'',
		`- 쪽: /${own}/${slug}/${v.pages.length ? ` (속 페이지: ${v.pages.map((p) => `${p.name}(\`${p.path}/\`)`).join(', ')})` : ''}`,
		`- 처음부터 끝까지 스크롤한 녹화: /${own}/k/media/${slug}.mp4`,
		...(f.versions.length > 1 ? [`- 판: ${f.versions.map((x) => (x.slug === slug ? `${x.label}(이 판)` : of(x))).join(' · ')}`] : []),
		...(project.settled?.slug === slug ? [`- 이 프로젝트가 정한 시안이다(${dayKo(project.settled.on)}).`] : []),
		...(isRouted(project.kind, project.id, slug)
			? [
					`- 코드: 공개 리포 ${REPO} 의 \`spikes/landing-directions/\` 아래`,
					`  - 쪽 \`src/routes/${own}/${slug}/\``,
					`  - 부품 \`src/lib/${code}/\``,
					`  - 만든 기록 \`notes/${code}.md\`: 임시로 둔 그림과 지어낸 수치도 여기에 있다`,
					`- 사진과 영상은 리포에 없다. 쪽이 부르는 주소에서 받는다.${records.has(`${own}/${slug}`) ? ` 출처와 사용 허가는 \`static/${own}/${slug}/MEDIA.md\`에 있다.` : ''}`
				]
			: [`- 코드: 공개 리포 ${REPO} 의 main에 아직 없다. 다른 가지에 있다.`]),
		`- 보드에 적힌 분류 · 평가 · 메모: /${own}/api/board (JSON)의 \`items\`에서 \`${slug}\`, 요소는 \`${slug}:<번호>\``,
		'',
		'`/`로 시작하는 주소는 이 글을 준 서버의 것이다.',
		'',
		'## 장면',
		'',
		'쪽의 위에서 아래로. 열었던 주소의 `sel`이나 `at`과 같은 것이 그 장면이다. `at`이 어느 것과도 같지 않으면 그 자리까지 시작한 마지막 장면이다(「0.50부터」의 0.50이 시작하는 자리). 자리는 쪽 맨 위에서 창 높이의 몇 배를 내려갔는지다(1440×900 창에서 1 = 900px).'
	];

	const scene = (named: Named, place: string, el?: BoardEl, said = '') => {
		const where = [`\`${asked(named)}\``, place];
		if (el?.study === slug) {
			if (el.span) where.push(`${el.span[0].toFixed(2)}–${el.span[1].toFixed(2)}에서 움직인다`);
			if (el.phoneAt !== undefined) where.push(`휴대폰(390×844)에서는 ${el.phoneAt.toFixed(2)}`);
			where.push(`그림 /${own}/board/media/${slug}-${el.n}.webp`);
		}
		out.push('', `### ${named.name} ${named.title}`, where.join(' · '), ...(said ? ['', said] : []));
	};
	const listed = scenesOf(slug);
	for (const [i, s] of listed.entries()) {
		const el = elementById.get(s.id);
		const from = el && el.study !== slug ? `앞선 시안의 ${handleForId(el.id)}에서 이어받은 장면이다. ` : '';
		scene(sceneNamed(slug, s), `${i + 1}번째 · ${beginsAt(slug, s).toFixed(2)}부터 · 자리 ${down(s.at * lengthOf(slug))}`, el, el && from + el.what);
	}
	// An element through many scenes, or one that has no stretch of the page to itself, is none of them.
	for (const el of elementsOf(slug)) if (!listed.some((s) => s.id === el.id)) scene(elementNamed(el), `장면 목록 밖의 요소 · 자리 ${down(el.at)}`, el, el.what);
	return `${out.join('\n')}\n`;
}
