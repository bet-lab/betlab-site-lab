<script lang="ts">
	import List from '#lib/e1-points-v2/people-d/List.svelte';
	import { HERE, PREFIX } from '#lib/e1-points-v2/people-h/here.js';
</script>

<!-- the list of candidate D, opening this candidate's profiles -->
<List here={HERE} prefix={PREFIX} />
