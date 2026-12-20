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

	// Filter sesuai kata yang diketik, lalu urutkan sesuai abjad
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

<h1>GOTRANS</h1>
<h2>Daftar tarif kendaraan</h2>
<p>Tarif belum termasuk tol.</p>

<input type="search" placeholder="Cari tujuan, misalnya Madiun" bind:value={cari} />

{#if pesanError}<p>Error: {pesanError}</p>{/if}
{#if dimuat && baris.length === 0}<p>Tujuan tidak ditemukan.</p>{/if}

<table border="1" cellpadding="6">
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
