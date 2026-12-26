// The afternoon of the ?ai=c frame in numbers, worked out beforehand (notes/e2-film-v3.md): the façade's windows, what
// the building across the street casts on it at three o'clock and where that goes, when the sun is in each window, and the
// cooling the whole face takes with its blinds up and with the model.
// Places are in px of the photograph (2336 × 1752, 62.6 px to a metre).

/** The windows: 12 columns, 7 floors (the lowest runs out of the picture). */
export const COLS = [[76, 170], [265, 359], [455, 549], [644, 740], [835, 930], [1025, 1121], [1215, 1311], [1406, 1501], [1596, 1692], [1785, 1881], [1973, 2071], [2162, 2261]] as const;
export const ROWS = [[373, 527], [594, 749], [814, 971], [1034, 1189], [1254, 1408], [1475, 1626], [1694, 1752]] as const;
/** The shadow at three o'clock on the piers' face: to the left of each x it begins at that height, and right of the last there is none. */
export const STEPS = [[700, 470], [1172, 705], [1740, 940]] as const;
/** What stands on the roofs across the street: two stair heads and two flues (left, top, right, bottom). */
export const ON_ROOF = [[206, 318, 398, 470], [505, 366, 537, 470], [884, 590, 918, 705], [1322, 787, 1600, 940]] as const;
/** The hour, how far the shadow has gone to the right and up since three, and how much further to the left and down it falls in a bay. */
export const WAY = [[15.0, 0.0, 0.0, 15.9, 23.0], [15.0833, 40.8, 56.6, 15.2, 22.0], [15.1667, 79.5, 110.3, 14.5, 21.1], [15.25, 116.3, 161.2, 13.9, 20.2], [15.3333, 151.4, 209.8, 13.3, 19.3], [15.4167, 184.9, 256.1, 12.7, 18.5], [15.5, 217.0, 300.3, 12.1, 17.7], [15.5833, 247.7, 342.7, 11.6, 17.0], [15.6667, 277.3, 383.4, 11.1, 16.3], [15.75, 305.7, 422.5, 10.6, 15.6], [15.8333, 333.1, 460.1, 10.1, 14.9], [15.9167, 359.6, 496.4, 9.6, 14.3], [16.0, 385.2, 531.4, 9.2, 13.7]] as const;
/** The first and the last hour the sun is in each window, floor by floor (null: never that afternoon). */
export const SUNNY: readonly (readonly [number, number] | null)[] = [[15.0, 15.167], null, [15.0, 15.167], [15.0, 15.167], [15.0, 15.55], [15.0, 15.567], [15.0, 15.567], [15.0, 15.833], [15.0, 16.1], [15.0, 15.75], [15.0, 16.1], [15.0, 16.483], null, null, null, [15.0, 15.1], [15.0, 15.183], [15.0, 15.183], [15.0, 15.317], [15.0, 15.6], [15.0, 15.317], [15.0, 15.6], [15.0, 15.833], [15.0, 16.483], null, null, null, null, null, null, [15.0, 15.2], null, [15.0, 15.183], [15.0, 15.317], [15.0, 15.833], [15.0, 16.483], null, null, null, null, null, null, null, null, null, [15.0, 15.317], [15.0, 15.833], [15.0, 16.483], null, null, null, null, null, null, null, null, null, [15.0, 15.317], [15.0, 15.833], [15.0, 16.483], null, null, null, null, null, null, null, null, null, [15.0, 15.317], [15.0, 15.833], [15.0, 16.483], null, null, null, null, null, null, null, null, null, [15.0, 15.317], [15.0, 15.833], [15.0, 16.483]];
/** The shadow's edge at three as one line, bent into every bay it crosses (x, y, x, y …). */
export const EDGE = [0, 470, 45, 470, 45, 493.0, 186, 493.0, 186, 470, 206, 470, 206, 318, 398, 318, 398, 470, 424, 470, 424, 493.0, 489.1, 493.0, 489.1, 389.0, 521.1, 389.0, 521.1, 493.0, 565, 493.0, 565, 470, 613, 470, 613, 493.0, 684.1, 493.0, 684.1, 527, 700, 527, 700, 564, 684.1, 564, 684.1, 728.0, 756, 728.0, 756, 705, 804, 705, 804, 728.0, 868.1, 728.0, 868.1, 613.0, 902.1, 613.0, 902.1, 728.0, 946, 728.0, 946, 705, 994, 705, 994, 728.0, 1137, 728.0, 1137, 705, 1172, 705, 1172, 940, 1184, 940, 1184, 963.0, 1306.1, 963.0, 1306.1, 810.0, 1327, 810.0, 1327, 787, 1375, 787, 1375, 810.0, 1517, 810.0, 1517, 787, 1565, 787, 1565, 810.0, 1584.1, 810.0, 1584.1, 963.0, 1708, 963.0, 1708, 940, 1740, 940, 1740, 1812] as const;
/** The heat taken out of the 60 rooms, kW, every five minutes from half past two to five. */
export const COOLING = {
	open: [27.0, 27.1, 27.2, 27.3, 27.4, 27.5, 27.6, 36.5, 37.7, 37.5, 37.1, 36.6, 36.1, 35.7, 35.4, 35.1, 34.5, 34.0, 34.0, 33.9, 33.7, 33.7, 33.7, 33.7, 33.8, 33.8, 33.8, 33.4, 33.3, 33.3, 33.3],
	model: [27.0, 27.1, 27.2, 27.3, 27.4, 27.5, 26.2, 27.9, 28.1, 28.4, 28.5, 28.8, 28.9, 29.0, 29.1, 29.2, 29.2, 29.5, 29.6, 29.7, 29.9, 30.0, 30.0, 30.0, 29.9, 30.2, 30.3, 30.4, 30.5, 30.6, 30.7]
} as const;
