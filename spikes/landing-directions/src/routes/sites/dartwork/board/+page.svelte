<script lang="ts">
	// dartwork's board: the one board (#lib/board-v6/Board.svelte) with dartwork's studies.
	import Board from '#lib/board-v6/Board.svelte';
	import { dartwork } from '#lib/board/projects/dartwork.js';
	import { groups } from '#lib/dartwork/concepts.js';
</script>

<Board project={dartwork} {groups} />
