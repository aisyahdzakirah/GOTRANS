<script lang="ts">
	import { resolve } from '$app/paths';
	import { sesi } from '../../lib/sesi.svelte';
	import { labelStatus, rupiah, waktu } from '../../lib/format';
	import Banner from '../../lib/komponen/Banner.svelte';
	import {
		batalkanPesanan,
		kirimUlasan,
		muatRiwayat,
		ulasanDari,
		type Pesanan
	} from '../../lib/layanan/pemesanan';

	type Tab = 'semua' | 'berlangsung' | 'selesai' | 'tutup';
	const kelompok: Record<Tab, string[] | null> = {
		semua: null,
		berlangsung: ['diajukan', 'dijadwalkan', 'berjalan'],
		selesai: ['selesai'],
		tutup: ['ditolak', 'dibatalkan']
	};
	const namaTab: Record<Tab, string> = {
		semua: 'Semua',
		berlangsung: 'Berlangsung',
		selesai: 'Selesai',
		tutup: 'Ditolak / Dibatalkan'
	};

	let daftar = $state<Pesanan[]>([]);
	let memuat = $state(true);
	let tab = $state<Tab>('semua');
	let yakinBatal = $state<number | null>(null);
	let form = $state<Record<number, { rating: string; masukan: string }>>({});
	let galat = $state('');
	let sukses = $state('');

	const dalamTab = (t: Tab) => daftar.filter((p) => !kelompok[t] || kelompok[t].includes(p.status));
	let tampil = $derived(dalamTab(tab));

	async function muat() {
		if (!sesi.user) return;
		try {
			daftar = await muatRiwayat(sesi.user.id);
			for (const p of daftar) form[p.id] ??= { rating: '5', masukan: '' };
		} catch (e) {
			galat = 'Riwayat belum dapat dimuat: ' + (e instanceof Error ? e.message : '');
		}
		memuat = false;
	}

	$effect(() => {
		if (sesi.user) muat();
	});

	async function batalkan(p: Pesanan) {
		galat = sukses = '';
		try {
			await batalkanPesanan(p.id);
			sukses = 'Pengajuan dibatalkan.';
			yakinBatal = null;
			await muat();
		} catch (e) {
			galat = e instanceof Error ? e.message : 'Gagal membatalkan.';
		}
	}

	async function ulas(p: Pesanan) {
		galat = sukses = '';
		if (!sesi.user) return;
		try {
			await kirimUlasan(p.id, sesi.user.id, Number(form[p.id].rating), form[p.id].masukan);
			sukses = 'Terima kasih, ulasan Anda tersimpan.';
			await muat();
		} catch (e) {
			galat = 'Ulasan gagal dikirim: ' + (e instanceof Error ? e.message : '');
		}
	}
</script>

<svelte:head><title>Riwayat · Transportasi UNIDA Gontor</title></svelte:head>

<Banner judul="Riwayat Pesanan" sub="Pantau status dan riwayat pengajuan kendaraan Anda" />

<main class="wrap naik">
	<section class="kartu">
		<div class="tabs" role="tablist">
			{#each Object.keys(kelompok) as t (t)}
				<button
					class="tab"
					class:aktif={tab === t}
					role="tab"
					aria-selected={tab === t}
					onclick={() => (tab = t as Tab)}>{namaTab[t as Tab]} ({dalamTab(t as Tab).length})</button
				>
			{/each}
		</div>

		{#if galat}<p class="galat" role="alert">{galat}</p>{/if}
		{#if sukses}<p class="sukses" role="status">{sukses}</p>{/if}

		{#if memuat}
			<p class="redup">Memuat…</p>
		{:else if tampil.length === 0}
			<div class="kosong">
				{daftar.length === 0 ? 'Belum ada pengajuan.' : 'Tidak ada pesanan di kategori ini.'}
				{#if daftar.length === 0}
					<a href={resolve('/pesan')}>Ajukan sekarang</a>
				{/if}
			</div>
		{/if}

		{#each tampil as p (p.id)}
			{@const u = ulasanDari(p)}
			<article class="item">
				<h3>
					{p.tujuan?.nama ?? p.tujuan_lain}
					<span class="badge s-{p.status}">{labelStatus[p.status] ?? p.status}</span>
				</h3>
				<p>{p.jenis_kendaraan?.nama}</p>
				<p>{waktu(p.tgl_berangkat)} sampai {waktu(p.tgl_kembali)}</p>
				<p class="redup">Keperluan: {p.keperluan}</p>
				{#if p.estimasi_tarif}
					<p>Estimasi tarif: {rupiah(p.estimasi_tarif)} (belum termasuk tol)</p>
				{/if}
				{#if p.kendaraan || p.driver}
					<p>
						<strong>Armada:</strong>
						{p.kendaraan?.nama}{p.kendaraan?.plat ? ' · ' + p.kendaraan.plat : ''}
						{#if p.driver}· Driver {p.driver.nama}{/if}
					</p>
				{/if}
				{#if p.alasan_penolakan}<p class="galat">Alasan ditolak: {p.alasan_penolakan}</p>{/if}

				{#if p.status === 'diajukan'}
					<div class="baris-aksi">
						{#if yakinBatal === p.id}
							<span>Batalkan pengajuan ini?</span>
							<button class="btn btn-bahaya btn-kecil" onclick={() => batalkan(p)}>
								Ya, batalkan
							</button>
							<button class="btn btn-garis btn-kecil" onclick={() => (yakinBatal = null)}>
								Tidak
							</button>
						{:else}
							<button class="btn btn-garis btn-kecil" onclick={() => (yakinBatal = p.id)}>
								Batalkan pengajuan
							</button>
						{/if}
					</div>
				{:else if p.status === 'selesai'}
					{#if u}
						<p>
							Ulasan Anda: <span class="bintang">{'★'.repeat(u.rating)}</span>
							{u.masukan ?? ''}
						</p>
					{:else}
						<div class="baris-aksi">
							<select bind:value={form[p.id].rating} aria-label="Rating">
								{#each [5, 4, 3, 2, 1] as n (n)}
									<option value={String(n)}>{n} bintang</option>
								{/each}
							</select>
							<input
								placeholder="Masukan (opsional)"
								aria-label="Masukan"
								bind:value={form[p.id].masukan}
							/>
							<button class="btn btn-kecil" onclick={() => ulas(p)}>Kirim ulasan</button>
						</div>
					{/if}
				{/if}
			</article>
		{/each}
	</section>
</main>

<style>
	.bintang {
		color: var(--aksen);
		letter-spacing: 0.1em;
	}
</style>
