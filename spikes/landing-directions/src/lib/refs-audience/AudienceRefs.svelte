<script lang="ts">
	// The 사이트 tab of betlab's 참고 page (/sites/betlab/refs/): the reference sites of refs.ts (three
	// groups by reader, one of research-lab sites for their structure), in the view every project's
	// 사이트 tab uses (RefsJudge.svelte). Each site has its scroll recording and six stills; the marks
	// go on betlab's board state under `ref-<slug>`.
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import RefsJudge from './RefsJudge.svelte';
	import type { JudgeGroup, JudgeSite } from './judge.js';
	import { clipOf, lenses, posterOf, refs, stillOf } from './refs.js';

	let { store }: { store: BoardStore } = $props();

	const groups: JudgeGroup[] = lenses.map((l) => ({ id: l.id, name: l.name, about: l.about }));
	const sites: JudgeSite[] = refs.map((r) => {
		const labels = lenses.find((l) => l.id === r.lens)!.labels;
		return {
			id: r.id,
			slug: r.slug,
			group: r.lens,
			name: r.name,
			url: r.url,
			clip: clipOf(r),
			poster: posterOf(r),
			stills: Array.from({ length: r.stills }, (_, i) => ({ src: stillOf(r, i), caption: r.shots?.[i] })),
			// The stills of a site's structure are described; the line under the stage then also says
			// what the recording is.
			clipCaption: r.shots ? '랜딩의 스크롤 녹화' : undefined,
			fields: [
				[labels.feel, r.feel],
				[labels.wow, r.wow],
				['가져올 것', r.take],
				['두고 올 것', r.leave]
			],
			aside: r.alreadyIn ? `시안 ${r.alreadyIn}이 같은 계열의 장치를 이미 썼습니다.` : undefined
		};
	});
</script>

<RefsJudge {store} {groups} {sites} hint="스크롤 녹화를 보고 좋아요·싫어요를 누르면, 다음 시안의 컨셉을 그쪽으로 잡습니다." />
