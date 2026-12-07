<script lang="ts">
	// Below the stage the page scrolls normally. Each part carries one small variation from the same
	// world as the object: a close view of the collar, two finished instruments.
	import { MEDIA } from './media.js';
	import { PRODUCTS } from './content.js';
</script>

<section class="about" id="about">
	<div class="wrap split">
		<div class="copy">
			<h2 data-fade>Research made faster by AI, delivered as verified results.</h2>
			<p class="large" data-fade>
				We study and refine the procedure of doing research with AI, and apply it to client work.
			</p>
		</div>
		<img
			class="collar"
			src={`${MEDIA}/collar-960.webp`}
			width="960"
			height="640"
			loading="lazy"
			decoding="async"
			alt="Close view of the polished end of the glass bar where it meets the metal collar: fine graduation marks, a knurled ring, and the light fanning into a spectrum."
		/>
	</div>
</section>

<section class="products" id="products">
	<div class="wrap split">
		<div class="copy">
			<h2 data-fade>Software we build.</h2>
			<p class="large" data-fade>Services, libraries, and tools.</p>
			<ul class="items">
				{#each PRODUCTS as product (product.name)}
					<li data-fade>
						<h3>{product.name} <span class="license">{product.license}</span></h3>
						<p>{product.body}</p>
						<p class="links">
							{#each product.links as link (link.href)}
								<a href={link.href} rel="noreferrer">{link.label}</a>
							{/each}
						</p>
					</li>
				{/each}
			</ul>
		</div>
		<img
			class="instruments"
			src={`${MEDIA}/products-1240.webp`}
			width="1240"
			height="1152"
			loading="lazy"
			decoding="async"
			alt="Two finished instruments on the dark floor, each a polished glass element seated in a knurled metal base. A beam of light passes through both and throws two small spectra."
		/>
	</div>
</section>

<style>
	section {
		position: relative;
		background: var(--ink);
		color: var(--text);
		overflow: hidden;
	}
	.wrap {
		width: min(1200px, 100% - 2 * max(24px, 4vw));
		margin: 0 auto;
	}
	h2 {
		margin: 0;
		font-size: clamp(32px, 3.5vw, 50px);
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: -0.026em;
		text-wrap: balance;
	}
	.large {
		margin: 22px 0 0;
		max-width: 26em;
		font-size: clamp(17px, 1.45vw, 20px);
		line-height: 1.5;
		color: var(--text-2);
	}
	a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: rgb(255 255 255 / 0.3);
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
		transition: text-decoration-color 0.2s ease;
	}
	a:hover {
		text-decoration-color: #fff;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	.split {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		align-items: center;
		gap: clamp(32px, 5vw, 80px);
	}

	/* How we work */
	.about {
		padding-top: clamp(72px, 9vw, 128px);
	}
	.about h2 {
		max-width: 13em;
	}
	.collar {
		display: block;
		width: 100%;
		height: auto;
		-webkit-mask-image: radial-gradient(ellipse 56% 58% at 50% 52%, #000 44%, transparent 96%);
		mask-image: radial-gradient(ellipse 56% 58% at 50% 52%, #000 44%, transparent 96%);
	}
	/* Products */
	.products {
		padding-top: clamp(104px, 13vw, 184px);
	}
	.products .split {
		grid-template-columns: minmax(0, 11fr) minmax(0, 10fr);
		align-items: end;
	}
	.instruments {
		display: block;
		width: 100%;
		height: auto;
		-webkit-mask-image: radial-gradient(ellipse 60% 56% at 54% 60%, #000 46%, transparent 96%);
		mask-image: radial-gradient(ellipse 60% 56% at 54% 60%, #000 46%, transparent 96%);
	}
	.items {
		margin: clamp(40px, 5vw, 64px) 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.items li {
		padding: 26px 0 28px;
		border-bottom: 1px solid var(--line);
	}
	h3 {
		display: flex;
		align-items: baseline;
		gap: 14px;
		margin: 0;
		font-size: 24px;
		font-weight: 500;
		letter-spacing: -0.018em;
	}
	.license {
		font-size: 14px;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--text-3);
	}
	.items p {
		margin: 12px 0 0;
		max-width: 31em;
		font-size: 17px;
		line-height: 1.5;
		color: var(--text-2);
	}
	.items .links {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 26px;
		margin-top: 16px;
		font-size: 15.5px;
		font-weight: 500;
	}

	@media (max-width: 859.98px) {
		.split,
		.products .split {
			grid-template-columns: 1fr;
		}
		.collar {
			margin-top: -8px;
		}
		.instruments {
			width: 118%;
			max-width: none;
			margin: -8px 0 0 -18%;
		}
	}
</style>
