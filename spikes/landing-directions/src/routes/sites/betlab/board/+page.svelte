<script lang="ts">
	// betlab's board: the one board (#lib/board-v6/Board.svelte) with betlab's studies.
	import Board from '#lib/board-v6/Board.svelte';
	import { betlab } from '#lib/board/projects/betlab.js';
	import { groups } from '#lib/compare/concepts.js';
</script>

<Board project={betlab} {groups} />
