// The page's own motion: the opening's turns, the films, the drawings. One switch for all of it,
// read by whatever runs a clock (Stage, Opening, Close) and set by the control in the header
// (Pause.svelte). What the reader moves by scrolling is theirs and is not stopped.

export const motion = $state<{
	/** The motion is stopped. */
	paused: boolean;
	/** The control is in the header; the page can ask for it to be left out (+page.svelte). */
	control: boolean;
	/** What a picture has under the opening lines steps back while they stand; the page can ask for it not to. */
	hush: boolean;
}>({ paused: false, control: true, hush: true });
