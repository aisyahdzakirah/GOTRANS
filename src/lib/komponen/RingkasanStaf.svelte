<script lang="ts">
	import { resolve } from '$app/paths';
	import { sesi } from '../sesi.svelte';
	import { waktu } from '../format';
	import {
		cariPesananSerupa,
		muatPengajuan,
		muatPilihan,
		type Pengajuan
	} from '../layanan/verifikasi';

	let daftar = $state<Pengajuan[]>([]);
	let kendaraan = $state<Awaited<ReturnType<typeof muatPilihan>>['kendaraan']>([]);
	let memuat = $state(true);
	let galat = $state('');

	$effect(() => {
		if (!sesi.user) return;
		Promise.all([muatPengajuan(), muatPilihan()])
			.then(([p, pilihan]) => {
				daftar = p;
				kendaraan = pilihan.kendaraan;
			})
			.catch((e) => (galat = 'Ringkasan belum dapat dimuat: ' + e.message))
			.finally(() => (memuat = false));
	});

	let menunggu = $derived(daftar.filter((p) => p.status === 'diajukan'));

	// Pesanan aktif yang rentang waktunya mencakup hari ini
	let hariIni = $derived.by(() => {
		const n = new Date();
		const awal = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
		const akhir = awal + 24 * 60 * 60 * 1000;
		return daftar.filter(
			(p) =>
				['dijadwalkan', 'berjalan'].includes(p.status) &&
				new Date(p.tgl_berangkat).getTime() < akhir &&
				new Date(p.tgl_kembali).getTime() >= awal
		);
	});

	const bertumpuk = (p: Pengajuan) => {
		const b = cariPesananSerupa(p, daftar, kendaraan);
		return b.disetujui.length + b.menunggu.length > 0;
	};
	let jumlahBentrok = $derived(menunggu.filter(bertumpuk).length);

	// Lima pengajuan terdekat yang perlu diproses
	let terdekat = $derived(menunggu.slice(0, 5));
</script>

{#if memuat}
	<div class="kartu"><p class="redup">Memuat ringkasan…</p></div>
{:else if galat}
	<div class="kartu"><p class="galat" role="alert">{galat}</p></div>
{:else}
	<div class="stat-grid">
		<div class="stat"><span>Pesanan masuk (menunggu)</span><strong>{menunggu.length}</strong></div>
		<div class="stat"><span>Jalan hari ini</span><strong>{hariIni.length}</strong></div>
		<div class="stat"><span>Jadwal bertumpuk</span><strong>{jumlahBentrok}</strong></div>
	</div>

	<section class="kartu">
		<h2>Pengajuan yang perlu diproses</h2>
		{#if terdekat.length === 0}
			<div class="kosong">Tidak ada pengajuan baru.</div>
		{:else}
			{#each terdekat as p (p.id)}
				<article class="item">
					<h3>
						{p.tujuan?.nama ?? p.tujuan_lain}
						{#if bertumpuk(p)}<span class="badge s-ditolak">Jadwal bertumpuk</span>{/if}
					</h3>
					<p>
						<strong>{p.profiles?.nama ?? 'Tanpa nama'}</strong> · {p.jenis_kendaraan?.nama}
					</p>
					<p class="redup">{waktu(p.tgl_berangkat)} sampai {waktu(p.tgl_kembali)}</p>
				</article>
			{/each}
		{/if}
		<div class="baris-aksi">
			<a class="btn btn-aksen" href={resolve('/staff')}>Buka Verifikasi</a>
			<a class="btn btn-garis" href={resolve('/staff/riwayat')}>Riwayat dan Excel</a>
		</div>
	</section>
{/if}
