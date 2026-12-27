<script lang="ts">
	import { sesi } from '../../../lib/sesi.svelte';
	import { labelStatus, rupiah, waktu } from '../../../lib/format';
	import { unduhExcel } from '../../../lib/ekspor';
	import Banner from '../../../lib/komponen/Banner.svelte';
	import { muatPengajuan, type Pengajuan } from '../../../lib/layanan/verifikasi';

	let boleh = $derived(sesi.role === 'staf' || sesi.role === 'admin');
	let daftar = $state<Pengajuan[]>([]);
	let memuat = $state(true);
	let galat = $state('');
	let mengunduh = $state(false);

	let status = $state('');
	let dari = $state('');
	let sampai = $state('');
	let cari = $state('');

	$effect(() => {
		if (!boleh || !sesi.user) return;
		muatPengajuan()
			// Terbaru di atas
			.then((p) => (daftar = [...p].sort((a, b) => b.tgl_berangkat.localeCompare(a.tgl_berangkat))))
			.catch((e) => (galat = 'Riwayat belum dapat dimuat: ' + e.message))
			.finally(() => (memuat = false));
	});

	// Filter berdasarkan status, rentang tanggal berangkat, dan kata kunci
	let tampil = $derived(
		daftar.filter((p) => {
			const tgl = p.tgl_berangkat.slice(0, 10);
			const kata = cari.trim().toLowerCase();
			return (
				(!status || p.status === status) &&
				(!dari || tgl >= dari) &&
				(!sampai || tgl <= sampai) &&
				(!kata ||
					[p.profiles?.nama, p.profiles?.nim, p.tujuan?.nama, p.tujuan_lain, p.driver?.nama]
						.join(' ')
						.toLowerCase()
						.includes(kata))
			);
		})
	);

	async function unduh() {
		galat = '';
		mengunduh = true;
		try {
			await unduhExcel(tampil);
		} catch (e) {
			galat = 'Excel gagal dibuat: ' + (e instanceof Error ? e.message : '');
		}
		mengunduh = false;
	}
</script>

<svelte:head><title>Riwayat Pesanan · Transportasi UNIDA Gontor</title></svelte:head>

<Banner judul="Riwayat Semua Pesanan" sub="Telusuri data pesanan dan unduh sebagai Excel" />

<main class="wrap naik">
	{#if !sesi.siap || (boleh && memuat)}
		<div class="kartu"><p class="redup">Memuat…</p></div>
	{:else if !boleh}
		<div class="kartu"><p class="galat">Halaman ini khusus staf transportasi.</p></div>
	{:else}
		<section class="kartu">
			<div class="filter">
				<label>
					Status
					<select bind:value={status}>
						<option value="">Semua status</option>
						{#each Object.keys(labelStatus) as s (s)}
							<option value={s}>{labelStatus[s]}</option>
						{/each}
					</select>
				</label>
				<label>Berangkat dari <input type="date" bind:value={dari} /></label>
				<label>Sampai <input type="date" bind:value={sampai} /></label>
				<label>
					Cari
					<input type="search" bind:value={cari} placeholder="Nama, NIM, tujuan, driver" />
				</label>
			</div>

			<div class="baris-aksi">
				<span class="redup">{tampil.length} dari {daftar.length} pesanan</span>
				<button class="btn btn-aksen" disabled={mengunduh || tampil.length === 0} onclick={unduh}>
					{mengunduh ? 'Membuat Excel…' : 'Unduh Excel (.xlsx)'}
				</button>
			</div>

			{#if galat}<p class="galat" role="alert">{galat}</p>{/if}

			{#if tampil.length === 0}
				<div class="kosong">Tidak ada data yang cocok dengan filter.</div>
			{:else}
				<div class="gulir">
					<table>
						<thead>
							<tr>
								<th>Berangkat</th>
								<th>Pemohon</th>
								<th>Tujuan</th>
								<th>Kendaraan</th>
								<th>Driver</th>
								<th>Tarif</th>
								<th>Status</th>
							</tr>
						</thead>
						<tbody>
							{#each tampil as p (p.id)}
								<tr>
									<td>{waktu(p.tgl_berangkat)}</td>
									<td>
										{p.profiles?.nama ?? 'Tanpa nama'}
										{#if p.profiles?.nim}<br /><span class="redup">{p.profiles.nim}</span>{/if}
									</td>
									<td>{p.tujuan?.nama ?? p.tujuan_lain}</td>
									<td>
										{p.jenis_kendaraan?.nama}
										{#if p.kendaraan}<br /><span class="redup"
												>{p.kendaraan.plat ?? p.kendaraan.nama}</span
											>{/if}
									</td>
									<td>{p.driver?.nama ?? '-'}</td>
									<td>{p.estimasi_tarif ? rupiah(p.estimasi_tarif) : '-'}</td>
									<td
										><span class="badge s-{p.status}">{labelStatus[p.status] ?? p.status}</span></td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>
	{/if}
</main>

<style>
	.filter {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: 0.8rem;
		margin-bottom: 1rem;
	}
	.baris-aksi {
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.8rem;
	}
	.gulir {
		overflow-x: auto;
		border: 1px solid var(--garis);
		border-radius: 10px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.88rem;
	}
	th,
	td {
		padding: 0.6rem 0.8rem;
		text-align: left;
		vertical-align: top;
		white-space: nowrap;
	}
	th {
		background: var(--navy);
		color: #fff;
	}
	tbody tr:nth-child(even) {
		background: #f5f8fd;
	}
</style>
