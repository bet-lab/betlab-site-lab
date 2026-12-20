<!-- The two stops beyond the walk, available from the opening in both motion settings. -->
<nav aria-label="홈 바로가기">
	<a class="under" href="#about">교육과 활동</a>
	<a class="under" href="#news">소식</a>
</nav>

<style>
	nav {
		display: flex;
		gap: 20px;
		margin-top: clamp(10px, 2.4svh, 24px);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	nav a {
		pointer-events: auto;
		display: inline-flex;
		align-items: center;
		min-width: 44px;
		min-height: 44px;
		text-decoration-color: rgb(226 164 110 / 0.75);
	}
	nav a:is(:hover, :focus-visible) {
		color: var(--glow);
	}
</style>
