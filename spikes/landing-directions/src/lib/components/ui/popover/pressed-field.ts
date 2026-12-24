/**
 * For the content of a bits-ui popover: what to do as it closes, so that a press on a field of the page leaves the
 * keyboard in that field. By itself a closing popover hands the keyboard back to the button that opened it, and what is
 * typed next would miss the field. One for each popover: it holds the field from the press until it has closed.
 */
export function toPressedField() {
	let field: HTMLElement | null = null;
	return {
		onInteractOutside(e: Event) {
			const at = !e.defaultPrevented && e.target instanceof Element ? e.target : null;
			field = at?.closest<HTMLElement>('input, textarea, [contenteditable]') ?? null;
		},
		onCloseAutoFocus(e: Event) {
			if (field && !e.defaultPrevented) {
				e.preventDefault();
				field.focus({ preventScroll: true });
			}
			field = null;
		}
	};
}
