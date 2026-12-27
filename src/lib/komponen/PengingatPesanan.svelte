<script lang="ts">
	import { resolve } from '$app/paths';
	import { supabase } from '../supabase';
	import { sesi } from '../sesi.svelte';
	import { waktu } from '../format';

	type Pesanan = {
		id: number;
		status: 'diajukan' | 'dijadwalkan' | 'berjalan' | 'ditolak';
		alasan_penolakan: string | null;
		tgl_berangkat: string;
		tgl_kembali: string;
		tujuan_lain: string | null;
		jenis_kendaraan: { nama: string } | null;
		tujuan: { nama: string } | null;
	};

	// Teks yang dilihat pengguna untuk tiap status
	const label = {
		diajukan: { teks: 'Menunggu persetujuan', kelas: 'menunggu' },
		dijadwalkan: { teks: 'Disetujui', kelas: 'setuju' },
		berjalan: { teks: 'Sedang berjalan', kelas: 'jalan' },
		ditolak: { teks: 'Ditolak', kelas: 'tolak' }
	} as const;

	let daftar = $state<Pesanan[]>([]);
	let memuat = $state(true);
	let galat = $state('');

	$effect(() => {
		const user = sesi.user;
		if (!user) return;
		supabase
			.from('pemesanan')
			.select(
				'id, status, tgl_berangkat, tgl_kembali, tujuan_lain, alasan_penolakan, jenis_kendaraan(nama), tujuan(nama)'
			)
			.eq('mahasiswa_id', user.id)
			.in('status', ['diajukan', 'dijadwalkan', 'berjalan', 'ditolak'])
			.order('tgl_berangkat', { ascending: true })
			.then(({ data, error }) => {
				if (error) galat = 'Pengingat belum dapat dimuat: ' + error.message;
				else {
					// Pengajuan ditolak hanya diingatkan selama jadwal yang diminta belum lewat
					daftar = ((data ?? []) as unknown as Pesanan[]).filter(
						(p) => p.status !== 'ditolak' || new Date(p.tgl_berangkat) > new Date()
					);
				}
				memuat = false;
			});
	});
</script>

{#if memuat}
	<p class="redup">Memuat pengajuan…</p>
{:else if galat}
	<p class="galat" role="alert">{galat}</p>
{:else if daftar.length === 0}
	<div class="kosong">Belum ada pengajuan yang sedang berjalan.</div>
{:else}
	<ul>
		{#each daftar as p (p.id)}
			{@const s = label[p.status]}
			<li class={s.kelas}>
				<div class="info">
					<strong>{p.tujuan?.nama ?? p.tujuan_lain}</strong>
					<span class="redup">{p.jenis_kendaraan?.nama}</span>
					<span class="redup">{waktu(p.tgl_berangkat)} – {waktu(p.tgl_kembali)}</span>
				</div>
				<span class="status">{s.teks}</span>
				{#if p.status === 'ditolak' && p.alasan_penolakan}
					<p class="alasan">{p.alasan_penolakan}</p>
				{/if}
			</li>
		{/each}
	</ul>
	<a class="semua" href={resolve('/riwayat')}>Lihat semua di Riwayat →</a>
{/if}

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.7rem;
	}
	li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		padding: 0.9rem 1rem;
		border: 1px solid var(--garis);
		border-left: 5px solid var(--redup);
		border-radius: 12px;
		background: #fff;
	}
	li.menunggu {
		border-left-color: #d99a00;
	}
	li.setuju {
		border-left-color: var(--hijau);
	}
	li.tolak {
		border-left-color: #b3261e;
	}
	li.jalan {
		border-left-color: var(--biru);
	}
	.info {
		display: grid;
		gap: 0.1rem;
		font-size: 0.9rem;
	}
	.info strong {
		font-size: 1rem;
	}
	.status {
		padding: 0.25rem 0.85rem;
		border-radius: 99px;
		font-size: 0.8rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.menunggu .status {
		background: #fff3cd;
		color: #7a5b00;
	}
	.setuju .status {
		background: #e4f2ea;
		color: var(--hijau);
	}
	.tolak .status {
		background: #fdecea;
		color: #b3261e;
	}
	.alasan {
		flex-basis: 100%;
		margin: 0;
		font-size: 0.88rem;
		color: #b3261e;
	}
	.jalan .status {
		background: var(--biru-muda);
		color: var(--biru);
	}
	.semua {
		display: inline-block;
		margin-top: 0.8rem;
		font-size: 0.88rem;
		font-weight: 600;
		text-decoration: none;
	}
	.semua:hover {
		text-decoration: underline;
	}
</style>
