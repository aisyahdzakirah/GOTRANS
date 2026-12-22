<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { sesi, masukGoogle } from '../../lib/sesi.svelte';

	let memproses = $state(false);
	let pesan = $state('');

	// Kalau sudah login, tidak perlu di halaman ini lagi
	$effect(() => {
		if (sesi.siap && sesi.user) goto(resolve('/'));
	});

	async function masuk() {
		memproses = true;
		pesan = '';
		const { error } = await masukGoogle();
		if (error) {
			pesan = 'Login belum bisa dipakai: ' + error.message;
			memproses = false;
		}
	}
</script>

<svelte:head>
	<title>Masuk · Transportasi UNIDA Gontor</title>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="halaman">
	<section class="foto">
		<div class="teks">
			<p class="lencana">GOTRANS</p>
			<h2>Pesan kendaraan kampus, tanpa antre di kantor.</h2>
			<ul>
				<li>Ajukan dan unggah izin DKP dari mana saja</li>
				<li>Pantau status pengajuan langsung di web</li>
				<li>Tarif jelas sejak sebelum memesan</li>
			</ul>
		</div>
	</section>

	<section class="panel">
		<div class="kartu">
			<img class="logo" src="/logo-unida.png" alt="Logo UNIDA Gontor" />
			<h1>Transportasi UNIDA</h1>
			<p class="sub">Sistem Manajemen Transportasi</p>

			<button class="google" onclick={masuk} disabled={memproses}>
				<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
					<path
						fill="#EA4335"
						d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
					/>
					<path
						fill="#4285F4"
						d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
					/>
					<path
						fill="#FBBC05"
						d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
					/>
					<path
						fill="#34A853"
						d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
					/>
				</svg>
				{memproses ? 'Mengalihkan…' : 'Masuk dengan Google'}
			</button>

			{#if pesan}<p class="error">{pesan}</p>{/if}
			<p class="catatan">Gunakan akun Google-mu. Setelah masuk, lengkapi profil sebelum memesan.</p>
			<p class="hakcipta">© 2026 UNIDA Gontor</p>
		</div>
	</section>
</div>

<style>
	.halaman {
		display: grid;
		grid-template-columns: 1.15fr 1fr;
		min-height: 100vh;
		font-family: 'Poppins', system-ui, sans-serif;
		color: #0f2a4a;
	}
	.foto {
		position: relative;
		background:
			linear-gradient(
				to top,
				rgba(7, 32, 66, 0.92) 0%,
				rgba(7, 32, 66, 0.35) 45%,
				rgba(7, 32, 66, 0.1) 100%
			),
			url('/foto-kampus.jpg') center bottom / cover no-repeat;
		display: flex;
		align-items: flex-end;
	}
	.teks {
		padding: 2.5rem;
		color: white;
		max-width: 520px;
	}
	.lencana {
		display: inline-block;
		margin: 0 0 0.8rem;
		padding: 0.2rem 0.8rem;
		border-radius: 99px;
		background: #f2b90f;
		color: #072042;
		font-weight: 700;
		letter-spacing: 0.08em;
		font-size: 0.85rem;
	}
	h2 {
		margin: 0 0 1rem;
		font-size: clamp(1.4rem, 2.6vw, 2rem);
		line-height: 1.25;
		font-weight: 600;
	}
	ul {
		margin: 0;
		padding-left: 1.1rem;
		display: grid;
		gap: 0.3rem;
		font-size: 0.95rem;
		opacity: 0.95;
	}
	.panel {
		display: grid;
		place-items: center;
		padding: 1.5rem;
		background: #f4f7fb;
	}
	.kartu {
		width: 100%;
		max-width: 400px;
		background: white;
		border-radius: 20px;
		padding: 2.2rem 2rem 1.6rem;
		text-align: center;
		box-shadow: 0 20px 50px rgba(11, 61, 145, 0.12);
	}
	.logo {
		width: 130px;
		height: auto;
		margin-bottom: 0.6rem;
	}
	h1 {
		margin: 0;
		font-size: 1.5rem;
		font-weight: 700;
		color: #0a3b6b;
	}
	.sub {
		margin: 0.2rem 0 1.6rem;
		color: #5a6f89;
		font-size: 0.95rem;
	}
	.google {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.7rem;
		padding: 0.85rem 1rem;
		font:
			500 1rem 'Poppins',
			system-ui,
			sans-serif;
		color: #0f2a4a;
		background: white;
		border: 1.5px solid #c7d7ea;
		border-radius: 12px;
		cursor: pointer;
		transition:
			box-shadow 0.15s,
			border-color 0.15s;
	}
	.google:hover:not(:disabled) {
		border-color: #1565a8;
		box-shadow: 0 4px 14px rgba(21, 101, 168, 0.18);
	}
	.google:disabled {
		opacity: 0.7;
		cursor: wait;
	}
	.google:focus-visible {
		outline: 3px solid #f2b90f;
		outline-offset: 2px;
	}
	.error {
		color: #b3261e;
		font-size: 0.9rem;
		margin: 0.8rem 0 0;
	}
	.catatan {
		margin: 1rem 0 0;
		font-size: 0.82rem;
		color: #5a6f89;
	}
	.hakcipta {
		margin: 1.4rem 0 0;
		font-size: 0.78rem;
		color: #8a9bb0;
	}
	@media (max-width: 820px) {
		.halaman {
			grid-template-columns: 1fr;
			grid-template-rows: 240px auto;
		}
		.teks {
			padding: 1.2rem;
		}
		ul {
			display: none;
		}
		h2 {
			margin: 0;
			font-size: 1.15rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.google {
			transition: none;
		}
	}
</style>
