<script lang="ts">
	import { resolve } from '$app/paths';
	import { supabase } from '../../lib/supabase';
	import { sesi } from '../../lib/sesi.svelte';

	type Ulasan = { rating: number; masukan: string | null };
	type Pesanan = {
		id: number;
		status: string;
		tgl_berangkat: string;
		tgl_kembali: string;
		keperluan: string;
		tujuan_lain: string | null;
		estimasi_tarif: number | null;
		alasan_penolakan: string | null;
		jenis_kendaraan: { nama: string } | null;
		tujuan: { nama: string } | null;
		ulasan: Ulasan | Ulasan[] | null;
	};

	let daftar = $state<Pesanan[]>([]);
	let form = $state<Record<number, { rating: string; masukan: string }>>({});
	let pesan = $state('');

	async function muat() {
		if (!sesi.user) return;
		const { data } = await supabase
			.from('pemesanan')
			.select(
				'id, status, tgl_berangkat, tgl_kembali, keperluan, tujuan_lain, estimasi_tarif, alasan_penolakan, jenis_kendaraan(nama), tujuan(nama), ulasan(rating, masukan)'
			)
			.eq('mahasiswa_id', sesi.user.id)
			.order('created_at', { ascending: false });
		daftar = (data ?? []) as unknown as Pesanan[];
		for (const p of daftar) form[p.id] ??= { rating: '5', masukan: '' };
	}

	$effect(() => {
		if (sesi.user) muat();
	});

	// Hasil relasi bisa berupa satu objek atau daftar, jadi diseragamkan
	const ulasanDari = (p: Pesanan) => (Array.isArray(p.ulasan) ? (p.ulasan[0] ?? null) : p.ulasan);

	async function batalkan(p: Pesanan) {
		pesan = '';
		const { error } = await supabase
			.from('pemesanan')
			.update({ status: 'dibatalkan' })
			.eq('id', p.id);
		if (error) {
			pesan = 'Gagal membatalkan: ' + error.message;
			return;
		}
		await muat();
	}

	async function kirimUlasan(p: Pesanan) {
		pesan = '';
		const { error } = await supabase.from('ulasan').insert({
			pemesanan_id: p.id,
			mahasiswa_id: sesi.user?.id,
			rating: Number(form[p.id].rating),
			masukan: form[p.id].masukan.trim() || null
		});
		if (error) {
			pesan = 'Ulasan gagal dikirim: ' + error.message;
			return;
		}
		await muat();
	}

	const waktu = (s: string) =>
		new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
	const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');
</script>

<main>
	<a href={resolve('/')}>← Kembali</a>
	<h1>Riwayat pesanan</h1>

	{#if !sesi.siap}
		<p>Memeriksa login…</p>
	{:else if !sesi.user}
		<p>Silakan masuk dengan Google dulu.</p>
	{:else}
		{#if pesan}<p class="error">{pesan}</p>{/if}
		{#each daftar as p (p.id)}
			{@const u = ulasanDari(p)}
			<article>
				<h2>{p.tujuan?.nama ?? p.tujuan_lain}</h2>
				<span class="badge s-{p.status}">{p.status}</span>
				<p>{p.jenis_kendaraan?.nama}</p>
				<p>{waktu(p.tgl_berangkat)} sampai {waktu(p.tgl_kembali)}</p>
				{#if p.estimasi_tarif}
					<p>Estimasi tarif: {rupiah(p.estimasi_tarif)} (belum termasuk tol)</p>
				{/if}
				{#if p.alasan_penolakan}<p class="error">Alasan ditolak: {p.alasan_penolakan}</p>{/if}

				{#if p.status === 'diajukan'}
					<button class="bahaya" onclick={() => batalkan(p)}>Batalkan pengajuan</button>
				{:else if p.status === 'selesai'}
					{#if u}
						<p>Ulasanmu: {'★'.repeat(u.rating)} {u.masukan ?? ''}</p>
					{:else}
						<div class="aksi">
							<select bind:value={form[p.id].rating}>
								{#each [5, 4, 3, 2, 1] as n (n)}<option value={String(n)}>{n} bintang</option
									>{/each}
							</select>
							<input placeholder="Masukan (opsional)" bind:value={form[p.id].masukan} />
							<button onclick={() => kirimUlasan(p)}>Kirim ulasan</button>
						</div>
					{/if}
				{/if}
			</article>
		{:else}
			<p>Belum ada pesanan.</p>
		{/each}
	{/if}
</main>

<style>
	main {
		max-width: 760px;
		margin: auto;
		padding: 1.5rem 1rem 3rem;
		color: #0f2a4a;
	}
	article {
		background: white;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
		padding: 1rem;
		margin-top: 1rem;
	}
	h2 {
		margin: 0 0 0.3rem;
	}
	p {
		margin: 0.2rem 0;
	}
	.badge {
		display: inline-block;
		background: #dbe7f7;
		color: #0b3d91;
		border-radius: 99px;
		padding: 0.1rem 0.6rem;
		font-weight: 600;
		font-size: 0.85rem;
	}
	.s-ditolak,
	.s-dibatalkan {
		background: #fde8e6;
		color: #b3261e;
	}
	.s-selesai {
		background: #e4f2ea;
		color: #1f7a4d;
	}
	.aksi {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.7rem;
	}
	select,
	input {
		padding: 0.5rem;
		font: inherit;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
	}
	input {
		flex: 1;
		min-width: 140px;
	}
	button {
		background: #0b3d91;
		color: white;
		border: 0;
		border-radius: 8px;
		padding: 0.5rem 0.9rem;
		font: inherit;
		cursor: pointer;
	}
	.bahaya {
		background: #b3261e;
		margin-top: 0.7rem;
	}
	.error {
		color: #b3261e;
	}
</style>
