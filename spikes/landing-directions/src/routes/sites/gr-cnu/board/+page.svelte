<script lang="ts">
	// gr-cnu's board: the one board (#lib/board-v6/Board.svelte) with gr-cnu's studies.
	import Board from '#lib/board-v6/Board.svelte';
	import { grCnu } from '#lib/board/projects/gr-cnu.js';
	import { groups } from '#lib/gr-cnu/concepts.js';
</script>

<Board project={grCnu} {groups} />
