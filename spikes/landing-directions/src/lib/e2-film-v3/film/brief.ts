// The panel's titles in their short form (panel.svelte.ts), on one line, so the panel covers less of the frame. A title that
// is not listed here stands as it is; the full one stays the panel's name for those who hear it.
const SHORT: Record<string, string> = {
	'Each window, the odds that it is lit one interval from now': 'Odds each window is lit next',
	'창마다 다음 시간대에 불이 켜져 있을 확률': '다음 시간대의 창별 점등 확률',
	'Load of the seven blocks, up to now and forecast': 'Load and forecast, seven blocks',
	'일곱 동의 부하: 지금까지의 값과 예측': '일곱 동의 부하와 예측',
	'From the mouth of the stack to the air, per kg of dry air in the exhaust': 'Stack to air, per kg dry air',
	'굴뚝 입구에서 대기까지, 배기 중 건공기 1 kg당': '굴뚝에서 대기까지, 건공기 1 kg당',
	'Sun on the roof, demand below, and the ground between them': 'Ground bridges sun and demand',
	'지붕 태양광과 건물 수요, 그 차이를 메우는 땅': '태양광과 수요의 차이를 메우는 땅',
	'The sun sets, the ground stays at 15°': 'Sun sets, ground stays at 15°',
	'Summer: vents open, the heat rises out': 'Summer, the heat rises out',
	'여름: 환기구를 열어 열을 위로 내보냄': '여름, 열을 위로 내보냄',
	'Autumn: the vents shut as it cools': 'Autumn, vents shut as it cools',
	'가을: 서늘해지면 환기구를 닫음': '가을, 서늘해지면 환기구를 닫음',
	'Winter: vents shut, sun-warmed air held': 'Winter, sun-warmed air held',
	'겨울: 환기구를 닫아 볕에 데운 공기를 가둠': '겨울, 볕에 데운 공기를 가둠',
	'Spring: the vents open as it warms': 'Spring, vents open as it warms',
	'봄: 따뜻해지면 환기구를 엶': '봄, 따뜻해지면 환기구를 엶',
	'Vents open in summer, shut in winter': 'Open in summer, shut in winter',
	'환기구를 여름엔 열고 겨울엔 닫음': '여름엔 열고 겨울엔 닫음',
	'Load of the target block and its forecast, by a model learned on two blocks around it': 'Target load forecast, learned on two nearby blocks',
	'Load of the target block and its forecast, by a model learned on the source block': 'Target load forecast, learned on the source block',
	'예측할 건물의 지금까지 부하와 예측, 주변 두 동을 학습한 모델로': '주변 두 동을 학습해 예측한 부하',
	'예측할 건물의 지금까지 부하와 예측, 다른 한 동을 학습한 모델로': '다른 한 동을 학습해 예측한 부하'
};

export const brief = (said: string) => SHORT[said] ?? said;
