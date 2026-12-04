<script lang="ts">
	// This used to pin a marker on every study ("SPIKE · <label> · some numbers and images are
	// stand-ins"). The owner asked for studies to be treated as finished pages: a maker's note on the
	// screen changes the balance of the design (2026-12-04). It now renders nothing; what is a
	// stand-in is recorded off the screen, in notes/<slug>.md and static/<slug>/MEDIA.md.
	// Pages still pass their label, so the component stays until their imports are removed.
	let { label: _label, note: _note }: { label: string; note?: string } = $props();
</script>
