<script lang="ts">
	let { judul, sub = '' }: { judul: string; sub?: string } = $props();
</script>

<section class="banner">
	<h1>{judul}</h1>
	{#if sub}<p>{sub}</p>{/if}
</section>

<style>
	.banner {
		background:
			linear-gradient(rgba(7, 32, 66, 0.84), rgba(7, 32, 66, 0.9)),
			url('/foto-kampus.jpg') center 38% / cover no-repeat;
		color: #fff;
		text-align: center;
		padding: 2.6rem 1rem 6rem;
	}
	h1 {
		font-size: clamp(1.7rem, 4vw, 2.5rem);
		font-weight: 700;
	}
	p {
		margin: 0.4rem 0 0;
		opacity: 0.85;
	}
</style>
