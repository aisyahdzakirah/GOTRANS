<script lang="ts">
	import { resolve } from '$app/paths';
	import { supabase } from '../../lib/supabase';
	import { sesi } from '../../lib/sesi.svelte';

	type Tugas = {
		id: number;
		status: string;
		tgl_berangkat: string;
		tgl_kembali: string;
		keperluan: string;
		jumlah_penumpang: number;
		tujuan_lain: string | null;
		profiles: { nama: string; no_hp: string } | null;
		jenis_kendaraan: { nama: string } | null;
		tujuan: { nama: string } | null;
		kendaraan: { nama: string; plat: string | null } | null;
	};

	let driverId = $state<number | null>(null);
	let tugas = $state<Tugas[]>([]);
	let log = $state<Record<number, { kmAwal: string; kmAkhir: string; kendala: string }>>({});
	let pesan = $state('');

	let boleh = $derived(sesi.role === 'driver' || sesi.role === 'admin');

	async function muat() {
		// Cari data driver milik akun yang sedang login
		const d = await supabase
			.from('driver')
			.select('id')
			.eq('profile_id', sesi.user?.id ?? '')
			.maybeSingle();
		driverId = d.data?.id ?? null;
		if (!driverId) return;

		const { data } = await supabase
			.from('pemesanan')
			.select(
				'id, status, tgl_berangkat, tgl_kembali, keperluan, jumlah_penumpang, tujuan_lain, profiles(nama, no_hp), jenis_kendaraan(nama), tujuan(nama), kendaraan(nama, plat)'
			)
			.eq('driver_id', driverId)
			.in('status', ['dijadwalkan', 'berjalan'])
			.order('tgl_berangkat');
		tugas = (data ?? []) as unknown as Tugas[];
		for (const t of tugas) log[t.id] ??= { kmAwal: '', kmAkhir: '', kendala: '' };
	}

	$effect(() => {
		if (boleh && sesi.user) muat();
	});

	async function mulai(t: Tugas) {
		pesan = '';
		const { error } = await supabase
			.from('pemesanan')
			.update({ status: 'berjalan' })
			.eq('id', t.id);
		if (error) {
			pesan = 'Gagal memulai: ' + error.message;
			return;
		}
		await muat();
	}

	async function selesai(t: Tugas) {
		const l = log[t.id];
		if (!l.kmAwal || !l.kmAkhir) {
			pesan = 'Isi km awal dan km akhir dulu.';
			return;
		}
		if (Number(l.kmAkhir) < Number(l.kmAwal)) {
			pesan = 'Km akhir tidak boleh lebih kecil dari km awal.';
			return;
		}
		pesan = '';

		// 1. Catat log harian
		const catat = await supabase.from('log_harian').insert({
			pemesanan_id: t.id,
			driver_id: driverId,
			km_awal: Number(l.kmAwal),
			km_akhir: Number(l.kmAkhir),
			kendala: l.kendala.trim() || null
		});
		if (catat.error) {
			pesan = 'Log gagal disimpan: ' + catat.error.message;
			return;
		}

		// 2. Tandai pemesanan selesai
		const { error } = await supabase.from('pemesanan').update({ status: 'selesai' }).eq('id', t.id);
		if (error) {
			pesan = 'Gagal menyelesaikan: ' + error.message;
			return;
		}
		await muat();
	}

	const waktu = (s: string) =>
		new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
</script>

<main>
	<a href={resolve('/')}>← Kembali</a>
	<h1>Tugas saya</h1>

	{#if !sesi.siap}
		<p>Memeriksa login…</p>
	{:else if !boleh}
		<p>Halaman ini khusus driver.</p>
	{:else if driverId === null}
		<p>Akunmu belum dihubungkan dengan data driver. Hubungi admin.</p>
	{:else}
		{#if pesan}<p class="error">{pesan}</p>{/if}
		{#each tugas as t (t.id)}
			<article>
				<h2>{t.tujuan?.nama ?? t.tujuan_lain}</h2>
				<span class="badge">{t.status}</span>
				<p>{t.kendaraan?.nama} {t.kendaraan?.plat ? `(${t.kendaraan.plat})` : ''}</p>
				<p>{waktu(t.tgl_berangkat)} sampai {waktu(t.tgl_kembali)}</p>
				<p>Pemesan: {t.profiles?.nama} · HP {t.profiles?.no_hp} · {t.jumlah_penumpang} penumpang</p>
				<p>Keperluan: {t.keperluan}</p>

				{#if t.status === 'dijadwalkan'}
					<button onclick={() => mulai(t)}>Mulai perjalanan</button>
				{:else}
					<div class="aksi">
						<input type="number" placeholder="Km awal" bind:value={log[t.id].kmAwal} />
						<input type="number" placeholder="Km akhir" bind:value={log[t.id].kmAkhir} />
						<input placeholder="Kendala (jika ada)" bind:value={log[t.id].kendala} />
						<button onclick={() => selesai(t)}>Selesaikan perjalanan</button>
					</div>
				{/if}
			</article>
		{:else}
			<p>Tidak ada tugas saat ini.</p>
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
	.aksi {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.7rem;
	}
	input {
		padding: 0.5rem;
		font: inherit;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
		flex: 1;
		min-width: 110px;
	}
	button {
		background: #0b3d91;
		color: white;
		border: 0;
		border-radius: 8px;
		padding: 0.5rem 0.9rem;
		font: inherit;
		cursor: pointer;
		margin-top: 0.7rem;
	}
	.aksi button {
		margin-top: 0;
	}
	.error {
		color: #b3261e;
	}
</style>
