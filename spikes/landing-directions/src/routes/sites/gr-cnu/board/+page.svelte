<script lang="ts">
	// gr-cnu's board: the one board (#lib/board/view/Board.svelte) with gr-cnu's studies.
	import Board from '#lib/board/view/Board.svelte';
	import { grCnu } from '#lib/board/projects/gr-cnu.js';
	import { groups } from '#lib/gr-cnu/concepts.js';
</script>

<Board project={grCnu} {groups} />
