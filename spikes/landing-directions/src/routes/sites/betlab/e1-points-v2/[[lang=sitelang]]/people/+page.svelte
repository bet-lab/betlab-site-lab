<script lang="ts">
	import List from '#lib/e1-points-v2/people-d/List.svelte';
	import { HERE, PREFIX } from '#lib/e1-points-v2/people/here.js';
</script>

<!-- everyone as a card of one size, each opening the member's profile -->
<List here={HERE} prefix={PREFIX} />
