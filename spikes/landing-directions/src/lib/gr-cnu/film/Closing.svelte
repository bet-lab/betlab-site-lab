<script lang="ts">
	// The end: the film's last scene held as an end card — the repaired building with its lights
	// on — and in its sky how to apply and whom to ask. Under it one quiet line: the name, the
	// house it belongs to, the sections.
	import { APPLY, CLOSING, NAV, SCENES, SITE } from './copy.js';
	import { TALL, WIDE, still } from './media.js';
</script>

<div class="end">
<section class="closing" id="apply" data-tone="night" aria-labelledby="apply-title">
	<picture>
		<source media="(max-aspect-ratio: 1/1)" srcset={still(TALL, 4)} />
		<img src={still(WIDE, 4)} alt={SCENES[4]} width="2560" height="1440" loading="lazy" decoding="async" />
	</picture>
	<div class="shade"></div>
	<div class="words">
		<h2 id="apply-title">
			{#each CLOSING.title as row (row)}<span>{row}</span>{/each}
		</h2>
		<dl>
			{#each CLOSING.rows as row (row.name)}
				<div>
					<dt>{row.name}</dt>
					<dd>{row.text}</dd>
				</div>
			{/each}
		</dl>
		<p class="doors">
			<a class="door" href={CLOSING.action.href}>{CLOSING.action.label}</a>
			<a class="more" href={CLOSING.again.href}>{CLOSING.again.label}</a>
		</p>
	</div>
</section>

<footer class="foot" data-tone="night">
	<p>
		<span class="name">{SITE.name}</span>
		<span class="home">{SITE.home}</span>
	</p>
	<nav aria-label="끝 줄 메뉴">
		{#each NAV as item (item.href)}
			<a href={item.href}>{item.label}</a>
		{/each}
		<a href={APPLY.href}>{APPLY.label}</a>
	</nav>
</footer>
</div>

<style>
	/* On a wide screen the end card and the closing line share the last screen, so the page comes
	   to rest with the sentence where it was set — not pushed up under the header by the line below. */
	@media (min-width: 900px) {
		.end {
			display: grid;
			grid-template-rows: 1fr auto;
			min-height: 100svh;
		}
		.end .closing {
			min-height: 0;
		}
	}
	.closing {
		position: relative;
		min-height: 100svh;
		overflow: hidden;
		background: #2d4768;
		scroll-margin-top: -72px;
	}
	picture,
	img,
	.shade {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	img {
		object-fit: cover;
		object-position: 42% 50%;
	}
	.shade {
		background: radial-gradient(120% 130% at 0% 24%, rgb(9 16 27 / 0.7) 0%, rgb(9 16 27 / 0.44) 30%, rgb(9 16 27 / 0) 58%);
	}
	.words {
		position: relative;
		width: min(25.5vw, 480px);
		margin-left: var(--gut);
		padding: calc(var(--head) + 13svh) 0 56px;
	}
	h2 {
		font-size: clamp(1.875rem, 3.1vw, 3.5rem);
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: -0.035em;
	}
	h2 span {
		display: block;
	}
	dl {
		margin-top: 32px;
		border-top: 1px solid rgb(255 255 255 / 0.34);
	}
	dl div {
		display: grid;
		grid-template-columns: 3.2em minmax(0, 1fr);
		column-gap: 16px;
		padding: 14px 0;
		border-bottom: 1px solid rgb(255 255 255 / 0.34);
	}
	dt {
		font-weight: 700;
	}
	dd {
		color: rgb(243 245 247 / 0.92);
	}
	.doors {
		margin-top: 28px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 28px;
	}
	.door {
		display: inline-block;
		padding: 13px 22px;
		background: var(--lamp);
		color: var(--ink);
		font-weight: 700;
	}
	.door:hover {
		background: #f8d59c;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 32px;
		padding: 28px var(--gut) 32px;
		background: var(--night);
		font-size: 0.9375rem;
	}
	.foot p {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 14px;
	}
	.name {
		font-weight: 700;
		letter-spacing: -0.02em;
	}
	.home {
		color: var(--mist);
	}
	.foot nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 clamp(18px, 2.4vw, 34px);
		font-weight: 600;
		color: var(--mist);
	}
	.foot nav a {
		padding: 11px 0;
	}
	.foot nav a:hover {
		color: var(--snow);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}

	@media (max-aspect-ratio: 1/1) {
		img {
			object-position: 50% 66%;
		}
		.shade {
			background: linear-gradient(to bottom, rgb(9 16 27 / 0.74), rgb(9 16 27 / 0.6) 34%, rgb(9 16 27 / 0) 60%);
		}
		.words {
			width: auto;
			max-width: 30rem;
			margin-right: var(--gut);
			padding-top: calc(var(--head) + 5svh);
		}
		dl {
			margin-top: 20px;
		}
		dl div {
			padding: 10px 0;
		}
		.doors {
			margin-top: 18px;
		}
	}
	@media (max-width: 899.98px) {
		.foot {
			display: block;
			padding-bottom: 36px;
		}
		.foot p {
			display: grid;
		}
		.foot nav {
			margin-top: 14px;
			gap: 0 22px;
		}
	}
</style>
