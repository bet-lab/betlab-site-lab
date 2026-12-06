<script lang="ts">
	// The spec page on its own (deep links: ?s=<study>, ?tab=terms&term=<id>). The same view is the
	// board's 스펙 tab.
	import appCss from '#lib/specs-draft/app.css?url';
	import SpecsView from '#lib/specs-draft/SpecsView.svelte';

	const cssHref = appCss.startsWith('/') ? `..${appCss}` : appCss;
</script>

<svelte:head>
	<title>betlab 보드 · 시안 스펙 v2 (초안)</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

<SpecsView />
