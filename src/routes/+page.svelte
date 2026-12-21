<script lang="ts">
	import { onMount } from 'svelte';
	import { supabase } from '../lib/supabase';

	const jenis = ['APV & LGX Travello', 'Elf', 'Innova Reborn', 'Pickup'];

	type BarisTarif = {
		harga: number;
		tujuan: { nama: string };
		jenis_kendaraan: { nama: string };
	};

	let tarif = $state<Record<string, Record<string, number>>>({});
	let pesanError = $state('');
	let dimuat = $state(false);
	let cari = $state('');

	let baris = $derived(
		Object.entries(tarif)
			.filter(([tujuan]) => tujuan.toLowerCase().includes(cari.toLowerCase()))
			.sort((a, b) => a[0].localeCompare(b[0]))
	);

	onMount(async () => {
		const { data, error } = await supabase
			.from('tarif')
			.select('harga, tujuan(nama), jenis_kendaraan(nama)');

		if (error) {
			pesanError = error.message;
			return;
		}

		const hasil: Record<string, Record<string, number>> = {};
		for (const t of (data ?? []) as unknown as BarisTarif[]) {
			const tujuan = t.tujuan.nama;
			if (!hasil[tujuan]) hasil[tujuan] = {};
			hasil[tujuan][t.jenis_kendaraan.nama] = t.harga;
		}
		tarif = hasil;
		dimuat = true;
	});

	const rupiah = (n?: number) => (n ? 'Rp' + n.toLocaleString('id-ID') : '-');
</script>

<svelte:head>
	<title>GOTRANS · Transportasi UNIDA Gontor</title>
</svelte:head>

<header>
	<div class="isi">
		<span class="logo">GOTRANS</span>
		<span>Transportasi UNIDA Gontor</span>
	</div>
</header>

<main>
	<h1>Daftar tarif kendaraan</h1>
	<p class="ket">Tarif belum termasuk tol. Tanda "-" berarti kendaraan tidak tersedia.</p>

	<input type="search" placeholder="Cari tujuan, misalnya Madiun" bind:value={cari} />

	{#if pesanError}<p class="error">Error: {pesanError}</p>{/if}
	{#if dimuat && baris.length === 0}<p class="ket">Tujuan tidak ditemukan.</p>{/if}

	<div class="tabel">
		<table>
			<thead>
				<tr>
					<th>Tujuan</th>
					{#each jenis as j (j)}<th>{j}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each baris as [tujuan, harga] (tujuan)}
					<tr>
						<td>{tujuan}</td>
						{#each jenis as j (j)}<td>{rupiah(harga[j])}</td>{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		background: #eef4fb;
		color: #0f2a4a;
	}
	header {
		background: #0b3d91;
		color: white;
	}
	.isi {
		max-width: 900px;
		margin: auto;
		padding: 0.9rem 1rem;
		display: flex;
		gap: 1rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.logo {
		font-weight: 800;
		font-size: 1.3rem;
		color: #f2b90f;
	}
	main {
		max-width: 900px;
		margin: auto;
		padding: 1.5rem 1rem 3rem;
	}
	h1 {
		margin: 0;
	}
	.ket {
		color: #5a6f89;
	}
	input {
		width: 100%;
		padding: 0.7rem;
		font-size: 1rem;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
		margin: 0.5rem 0 1rem;
		box-sizing: border-box;
	}
	.error {
		color: #b3261e;
	}
	.tabel {
		overflow-x: auto;
		background: white;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.6rem 0.8rem;
		text-align: left;
		white-space: nowrap;
	}
	th {
		background: #0b3d91;
		color: white;
	}
	tbody tr:nth-child(even) {
		background: #eef4fb;
	}
	td:first-child {
		font-weight: 600;
	}
</style>
