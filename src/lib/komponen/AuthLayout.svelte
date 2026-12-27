<script lang="ts">
	import type { Snippet } from 'svelte';

	let { judul, sub, children }: { judul: string; sub: string; children: Snippet } = $props();
</script>

<svelte:head><title>{judul} · GOTRANS UNIDA Gontor</title></svelte:head>

<div class="halaman">
	<section class="foto">
		<div class="teks">
			<p class="lencana">GOTRANS</p>
			<h2>Sistem Manajemen Transportasi Universitas Darussalam Gontor</h2>
			<ul>
				<li>Pengajuan peminjaman kendaraan secara daring</li>
				<li>Unggah dokumen perizinan tanpa datang ke kantor</li>
				<li>Pantau status pengajuan dan jadwal perjalanan</li>
			</ul>
		</div>
	</section>

	<section class="panel">
		<div class="kartu-auth">
			<img class="logo" src="/logo-unida.png" alt="Logo UNIDA Gontor" />
			<h1>{judul}</h1>
			<p class="sub">{sub}</p>
			{@render children()}
			<p class="hakcipta">© 2026 Universitas Darussalam Gontor</p>
		</div>
	</section>
</div>

<style>
	.halaman {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		min-height: 100vh;
	}
	.foto {
		background:
			linear-gradient(
				to top,
				rgba(7, 32, 66, 0.94) 0%,
				rgba(7, 32, 66, 0.55) 55%,
				rgba(7, 32, 66, 0.3) 100%
			),
			url('/foto-kampus.jpg') center / cover no-repeat;
		display: flex;
		align-items: flex-end;
	}
	.teks {
		padding: 3rem;
		color: #fff;
		max-width: 540px;
	}
	.lencana {
		display: inline-block;
		margin: 0 0 1rem;
		padding: 0.2rem 0.9rem;
		border-radius: 99px;
		background: var(--aksen);
		color: #072042;
		font-weight: 700;
		letter-spacing: 0.1em;
		font-size: 0.8rem;
	}
	h2 {
		margin: 0 0 1.1rem;
		font-size: clamp(1.4rem, 2.4vw, 1.9rem);
		font-weight: 600;
	}
	ul {
		margin: 0;
		padding-left: 1.1rem;
		display: grid;
		gap: 0.35rem;
		font-size: 0.93rem;
		opacity: 0.95;
	}
	.panel {
		display: grid;
		place-items: center;
		padding: 2rem 1.2rem;
		background: #f4f7fb;
	}
	.kartu-auth {
		width: 100%;
		max-width: 420px;
		background: #fff;
		border: 1px solid var(--garis);
		border-radius: 18px;
		padding: 2.2rem 2rem 1.5rem;
		box-shadow: 0 20px 50px rgba(10, 47, 92, 0.1);
	}
	.logo {
		display: block;
		width: 96px;
		height: auto;
		margin: 0 auto 1rem;
	}
	h1 {
		text-align: center;
		font-size: 1.4rem;
		font-weight: 700;
		color: var(--navy);
	}
	.sub {
		text-align: center;
		margin: 0.3rem 0 1.5rem;
		color: var(--redup);
		font-size: 0.92rem;
	}
	.hakcipta {
		margin: 1.5rem 0 0;
		text-align: center;
		font-size: 0.76rem;
		color: #8a9bb0;
	}

	/* Gaya bersama untuk isi form di halaman masuk dan daftar */
	.kartu-auth :global(form) {
		display: grid;
		gap: 1rem;
	}
	.kartu-auth :global(.sandi-bungkus) {
		position: relative;
	}
	.kartu-auth :global(.sandi-bungkus input) {
		padding-right: 6.2rem;
	}
	.kartu-auth :global(.lihat) {
		position: absolute;
		right: 0.5rem;
		bottom: 0.4rem;
		border: 0;
		background: none;
		color: var(--biru);
		font:
			600 0.78rem 'Poppins',
			system-ui,
			sans-serif;
		padding: 0.3rem 0.5rem;
		cursor: pointer;
		border-radius: 6px;
	}
	.kartu-auth :global(.lihat:hover) {
		background: var(--biru-muda);
	}
	.kartu-auth :global(.btn-utama) {
		width: 100%;
		padding: 0.8rem 1rem;
		font-size: 1rem;
		text-align: center;
	}
	.kartu-auth :global(.pisah) {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		margin: 1.2rem 0;
		color: var(--redup);
		font-size: 0.82rem;
	}
	.kartu-auth :global(.pisah::before),
	.kartu-auth :global(.pisah::after) {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--garis);
	}
	.kartu-auth :global(.google) {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.7rem;
		padding: 0.75rem 1rem;
		font:
			500 0.95rem 'Poppins',
			system-ui,
			sans-serif;
		color: var(--teks);
		background: #fff;
		border: 1.5px solid var(--garis);
		border-radius: 10px;
		cursor: pointer;
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.kartu-auth :global(.google:hover:not(:disabled)) {
		border-color: var(--biru);
		box-shadow: 0 4px 14px rgba(11, 61, 145, 0.14);
	}
	.kartu-auth :global(.google:disabled) {
		opacity: 0.65;
		cursor: wait;
	}
	.kartu-auth :global(.pindah) {
		margin: 1.2rem 0 0;
		text-align: center;
		font-size: 0.9rem;
		color: var(--redup);
	}
	.kartu-auth :global(.pindah a) {
		font-weight: 600;
		text-decoration: none;
	}
	.kartu-auth :global(.pindah a:hover) {
		text-decoration: underline;
	}
	@media (max-width: 860px) {
		.halaman {
			grid-template-columns: 1fr;
			grid-template-rows: 180px auto;
		}
		.teks {
			padding: 1.3rem;
		}
		ul {
			display: none;
		}
		h2 {
			margin: 0;
			font-size: 1.05rem;
		}
		.kartu-auth {
			padding: 1.8rem 1.4rem 1.3rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.kartu-auth :global(.google) {
			transition: none;
		}
	}
</style>
