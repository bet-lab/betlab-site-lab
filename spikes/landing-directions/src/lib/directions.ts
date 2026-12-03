// The direction studies served by this spike. Each lives in its own route and its own
// `src/lib/<slug>/` folder so the studies never share styling.
// Round 1 scenes centred on ground heat exchange (kept as research-topic assets); round 2 keeps
// each design language and recasts the scene as the landing's starting point: buildings, cities
// and energy systems improved through data science, Bayesian statistics and AI. Round 3 starts
// from concepts agreed with the owner and designs the whole scroll, not only the first screen.
// A revision never replaces the study it revises: it gets its own `<slug>-v2` route and lib folder
// and is listed right after the original, so both stay comparable.
export const directions = [
	// Round 4: the photo-pointillism line (D) extended into whole landings, two agreed stories.
	{ slug: 's1-reality', round: 4, label: 'S1', name: 'Reality dissolves into the research figure', nameKo: '현실이 점으로 풀려 연구의 그림이 된다', primary: 'Until Labs' },
	{ slug: 's1-reality-v2', round: 4, label: 'S1 v2', name: 'S1 revised: opens on the photograph, then turns into dots', nameKo: 'S1 수정판 — 사진으로 열고 점으로 바뀐다', primary: 'Until Labs' },
	{ slug: 's2-swarm', round: 4, label: 'S2', name: 'One swarm of dots, start to finish', nameKo: '한 장면에서 시작한 점이 끝까지 간다', primary: 'Until Labs' },
	{ slug: 's2-swarm-v2', round: 4, label: 'S2 v2', name: 'S2 revised: opens on the photograph, then turns into dots', nameKo: 'S2 수정판 — 사진으로 열고 점으로 바뀐다', primary: 'Until Labs' },
	// Round 3: concept agreed first, whole landing as one scroll experience.
	{ slug: 'k1-lenses', round: 3, label: 'K1', name: 'One city, four lenses', nameKo: '한 도시, 네 개의 렌즈', primary: 'Gradient Labs' },
	{ slug: 'k1-lenses-v2', round: 3, label: 'K1 v2', name: 'K1 revised: finer model and lens drawings', nameKo: 'K1 수정판 — 모형과 렌즈 그림의 디테일을 올림', primary: 'Gradient Labs' },
	{ slug: 'k2-scale', round: 3, label: 'K2', name: 'From a room to the city', nameKo: '방에서 도시까지', primary: 'Atlas Motion' },
	{ slug: 'k4-masterplan', round: 3, label: 'K4', name: 'The master plan sheet', nameKo: '마스터플랜 도면', primary: 'Cantor8' },
	{ slug: 'k5-data', round: 3, label: 'K5', name: 'From data to decisions', nameKo: '데이터가 결정이 되기까지', primary: 'Datalands' },
	{ slug: 'k5-data-v2', round: 3, label: 'K5 v2', name: 'K5 revised: restrained type, quieter close', nameKo: 'K5 수정판 — 서체를 절제하고 마무리를 조용하게', primary: 'Datalands' },
	{ slug: 'a2-instrument', round: 2, label: 'A2', name: 'Dark instrument', nameKo: '어두운 계측기·과학', primary: 'Modal' },
	{ slug: 'b2-cinematic', round: 2, label: 'B2', name: 'Cinematic industrial film', nameKo: '시네마틱 산업 영상', primary: 'T1 Energy' },
	{ slug: 'c2-editorial', round: 2, label: 'C2', name: 'Light editorial data', nameKo: '밝은 편집·데이터', primary: 'Etched' },
	{ slug: 'd2-nature', round: 2, label: 'D2', name: 'Natural photography + WebGL', nameKo: '실사·자연 + WebGL 효과', primary: 'Until Labs' },
	{ slug: 'a-instrument', round: 1, label: 'A', name: 'Dark instrument', nameKo: '어두운 계측기·과학', primary: 'Modal' },
	{ slug: 'b-cinematic', round: 1, label: 'B', name: 'Cinematic industrial film', nameKo: '시네마틱 산업 영상', primary: 'T1 Energy' },
	{ slug: 'c-editorial', round: 1, label: 'C', name: 'Light editorial data', nameKo: '밝은 편집·데이터', primary: 'Etched' },
	{ slug: 'd-nature', round: 1, label: 'D', name: 'Natural photography + WebGL', nameKo: '실사·자연 + WebGL 효과', primary: 'Until Labs' }
] as const;
