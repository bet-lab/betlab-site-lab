<script lang="ts">
	// The questions in their four groups, each opening on its answer and the pages that answer it further. They open without
	// script, and nothing else on the page moves with them.
	import { LOCATION } from '../pages.js';
	import { to } from '../site.js';
	import { GROUPS, said } from './copy.js';
</script>

<div class="questions">
	{#each GROUPS as g, i (g.name)}
		<section aria-labelledby="faq-{i}">
			<h2 id="faq-{i}">{g.name}</h2>
			<ul>
				{#each g.of as q (q.q)}
					<li>
						<details>
							<summary><span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span></summary>
							<div class="a">
								{#each q.a as a (a)}<p>{said(a)}</p>{/each}
								<div class="actions">
									{#each q.actions as action (action.path)}
										<a class="under" href={to(action.path)}>{action.label}</a>
									{/each}
								</div>
							</div>
						</details>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
	<p class="other">다른 질문은 <a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a></p>
</div>

<style>
	.questions {
		container-type: inline-size;
	}
	section {
		display: grid;
		grid-template-columns: 80px minmax(0, 1fr);
		column-gap: clamp(10px, 4cqw, 24px);
		border-top: 1px solid var(--paper-ink-3);
	}
	h2 {
		padding-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.6;
		color: var(--lamp-deep);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--line, var(--paper-rule));
	}
	/* what is gone to by key is not left under the head of the page */
	summary,
	a {
		scroll-margin: calc(var(--head-h) + 16px) 0 16px;
	}
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 13px;
		gap: 16px;
		align-items: center;
		min-height: 45px;
		padding: 9px 0;
		box-sizing: border-box;
		cursor: pointer;
		list-style: none;
		-webkit-tap-highlight-color: rgb(29 34 40 / 0.07);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.q {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
		text-wrap: balance;
	}
	/* a pointer's, not a finger's: it would stay on the question last tapped */
	@media (hover: hover) {
		summary:hover .q {
			text-decoration: underline var(--lamp-deep) 1px;
			text-underline-offset: 0.3em;
		}
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 13px;
		height: 13px;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6px;
		width: 13px;
		height: 1px;
		background: var(--paper-ink);
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		display: none;
	}
	.a {
		padding: 0 29px 14px 0;
		color: var(--paper-ink-2);
	}
	.a p + p {
		margin-top: 8px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		column-gap: 24px;
		margin-top: 2px;
	}
	.actions a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	.other {
		padding-top: 12px;
		border-top: 1px solid var(--paper-ink-3);
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	.other a {
		display: inline-block;
		padding-block: 8px;
		color: var(--paper-ink);
		font-weight: var(--fw-ui);
	}
	@container (max-width: 360px) {
		section {
			grid-template-columns: minmax(0, 1fr);
			padding-bottom: 14px;
		}
		h2 {
			padding-bottom: 2px;
		}
		summary {
			min-height: 48px;
		}
		.a {
			padding-right: 0;
		}
	}
</style>
