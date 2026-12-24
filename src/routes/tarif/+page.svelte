<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { supabase } from '../../lib/supabase';
	import Banner from '../../lib/komponen/Banner.svelte';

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
	// Kalau datang dari kartu di beranda, jenis kendaraan langsung terpilih (?jenis=Elf)
	let pilih = $state(page.url.searchParams.get('jenis') ?? '');

	let kolom = $derived(jenis.includes(pilih) ? [pilih] : jenis);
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

<svelte:head><title>Tarif · GOTRANS</title></svelte:head>

<Banner judul="Price List" sub="Tarif resmi layanan transportasi UNIDA Gontor" />

<main class="wrap naik">
	<section class="kartu">
		<h2>Daftar tarif kendaraan kampus</h2>
		<p class="redup">Tarif belum termasuk tol. Tanda "-" berarti kendaraan tidak tersedia.</p>

		<div class="tabs">
			<button class="tab" class:aktif={pilih === ''} onclick={() => (pilih = '')}>Semua</button>
			{#each jenis as j (j)}
				<button class="tab" class:aktif={pilih === j} onclick={() => (pilih = j)}>{j}</button>
			{/each}
		</div>

		<input type="search" placeholder="Cari tujuan, misalnya Madiun" bind:value={cari} />

		{#if pesanError}<p class="galat">Error: {pesanError}</p>{/if}
		{#if dimuat && baris.length === 0}<p class="kosong">Tujuan tidak ditemukan.</p>{/if}

		<div class="tabel-bungkus" style="margin-top: 0.8rem">
			<table>
				<thead>
					<tr>
						<th>Tujuan</th>
						{#each kolom as j (j)}<th>{j}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each baris as [tujuan, harga] (tujuan)}
						<tr>
							<td>{tujuan}</td>
							{#each kolom as j (j)}<td>{rupiah(harga[j])}</td>{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</main>
