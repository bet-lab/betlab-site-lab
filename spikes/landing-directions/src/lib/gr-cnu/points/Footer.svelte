<script lang="ts">
	// 발치: 머리줄과 같은 폭. 이름과 소속, 사이트맵(메뉴 넷 · 사업단의 글 셋 · 지원 안내).
	import { sitemap, site } from './copy.js';
</script>

<footer>
	<div class="row">
		<p class="id">
			<span class="n">{site.name}</span>
			<span class="b">{site.belongs}</span>
		</p>
		<nav aria-label="사이트맵">
			<ul class="col">
				{#each sitemap.links as item (item.href)}
					<li><a href={item.href}>{item.label}</a></li>
				{/each}
			</ul>
			<ul class="col">
				{#each sitemap.about as label (label)}
					<li><span>{label}</span></li>
				{/each}
			</ul>
			<ul class="col">
				<li><a href={sitemap.apply.href}>{sitemap.apply.label}</a></li>
			</ul>
		</nav>
	</div>
</footer>

<style>
	footer {
		position: relative;
		padding: 48px var(--gutter) 64px;
		color: var(--ink);
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 48px;
		padding-top: 32px;
		border-top: 1px solid var(--rule);
	}
	.id {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.n {
		font-size: 16px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.015em;
	}
	.b {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	nav {
		display: flex;
		gap: clamp(32px, 5vw, 80px);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	li a,
	li span {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink);
		text-decoration: none;
	}
	li span {
		color: var(--ink-2);
	}
	li a:hover {
		text-decoration: underline;
		text-underline-offset: 5px;
		text-decoration-thickness: 1px;
	}
	@media (max-width: 759px) {
		.row {
			flex-direction: column;
			gap: 28px;
		}
		nav {
			flex-wrap: wrap;
			gap: 8px 40px;
		}
		li a,
		li span {
			min-height: 44px;
			font-size: var(--fs-menu);
		}
	}
</style>
