<script lang="ts">
	import { resolve } from '$app/paths';
	import { sesi } from '../lib/sesi.svelte';
	import { fotoKendaraan } from '../lib/kendaraan';
	import Banner from '../lib/komponen/Banner.svelte';
	import PengingatPesanan from '../lib/komponen/PengingatPesanan.svelte';
	import RingkasanStaf from '../lib/komponen/RingkasanStaf.svelte';

	// Nama panggilan: kata pertama dari nama, atau bagian depan email bila nama belum diisi
	let panggilan = $derived(
		sesi.nama.includes('@') ? sesi.nama.split('@')[0] : sesi.nama.split(' ')[0]
	);

	let staf = $derived(sesi.role === 'staf' || sesi.role === 'admin');

	const jenis = ['APV & LGX Travello', 'Elf', 'Innova Reborn', 'Pickup'];

	const langkah = [
		{
			judul: 'Masuk dan lengkapi profil',
			isi: 'Masuk dengan email atau akun Google, lalu lengkapi profil (nama, NIM, nomor HP).'
		},
		{
			judul: 'Ajukan pemesanan',
			isi: 'Pilih kendaraan dan tujuan, isi jadwal, lalu unggah izin DKP.'
		},
		{
			judul: 'Pantau statusnya',
			isi: 'Staf memverifikasi pengajuanmu. Statusnya bisa dilihat langsung di Riwayat.'
		}
	];
</script>

<svelte:head><title>GOTRANS · Transportasi UNIDA Gontor</title></svelte:head>

<Banner
	judul={panggilan ? `Selamat datang, ${panggilan}` : 'Selamat Datang'}
	sub={staf
		? 'Ringkasan pengajuan transportasi yang perlu Anda proses'
		: 'Solusi mobilitas cerdas untuk seluruh civitas akademika UNIDA'}
/>

<main class="wrap naik">
	{#if staf}
		<RingkasanStaf />
	{:else}
		<section class="kartu">
			<h2>Pengingat pesanan</h2>
			<PengingatPesanan />
		</section>

		<section class="kartu intro">
			<div>
				<h2>Unit Transportasi UNIDA</h2>
				<p class="redup">
					Ajukan peminjaman kendaraan kampus dari mana saja, unggah izin DKP, dan pantau statusnya
					langsung di web. Tidak perlu lagi mengirim pesan berulang atau datang ke kantor.
				</p>
				<div class="baris-aksi">
					<a class="btn btn-aksen" href={resolve('/pesan')}>Ajukan sekarang</a>
					<a class="btn btn-garis" href={resolve('/riwayat')}>Lihat riwayat</a>
				</div>
			</div>
			<img src="/kendaraan-elf-panjang.jpg" alt="Elf kendaraan UNIDA" />
		</section>

		<section class="kartu">
			<h2>Pilih kategori kendaraan</h2>
			<div class="armada">
				{#each jenis as j (j)}
					<article>
						<div class="foto">
							{#each fotoKendaraan[j] ?? [] as f (f)}<img src={f} alt={j} loading="lazy" />{/each}
						</div>
						<h3>{j}</h3>
						<a
							class="btn btn-garis btn-kecil"
							href={resolve(`/tarif?jenis=${encodeURIComponent(j)}`)}
						>
							Lihat tarif
						</a>
					</article>
				{/each}
			</div>
		</section>

		<section class="kartu">
			<h2>Cara memesan</h2>
			<ol class="langkah">
				{#each langkah as l (l.judul)}
					<li>
						<strong>{l.judul}</strong>
						<span class="redup">{l.isi}</span>
					</li>
				{/each}
			</ol>
		</section>
	{/if}
</main>

<style>
	.intro {
		display: grid;
		grid-template-columns: 1.2fr 1fr;
		gap: 1.5rem;
		align-items: center;
	}
	.intro img {
		width: 100%;
		height: auto;
		mix-blend-mode: multiply;
	}
	.armada {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
		gap: 1rem;
	}
	.armada article {
		border: 1.5px solid var(--garis);
		border-radius: 14px;
		padding: 0.8rem;
		text-align: center;
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.armada article:hover {
		border-color: var(--biru);
		box-shadow: 0 8px 20px rgba(11, 61, 145, 0.12);
	}
	.foto {
		display: flex;
		gap: 0.3rem;
		height: 110px;
		align-items: center;
		justify-content: center;
		margin-bottom: 0.4rem;
	}
	.foto img {
		max-width: 100%;
		max-height: 100%;
		flex: 1;
		min-width: 0;
		object-fit: contain;
		mix-blend-mode: multiply;
	}
	h3 {
		font-size: 0.95rem;
		margin-bottom: 0.5rem;
	}
	.langkah {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 1rem;
		counter-reset: nomor;
	}
	.langkah li {
		counter-increment: nomor;
		display: grid;
		gap: 0.2rem;
		padding-left: 3rem;
		position: relative;
	}
	.langkah li::before {
		content: counter(nomor);
		position: absolute;
		left: 0;
		top: 0;
		width: 2.2rem;
		height: 2.2rem;
		border-radius: 50%;
		background: var(--navy);
		color: #fff;
		display: grid;
		place-items: center;
		font-weight: 700;
	}
	@media (max-width: 720px) {
		.intro {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.armada article {
			transition: none;
		}
	}
</style>
