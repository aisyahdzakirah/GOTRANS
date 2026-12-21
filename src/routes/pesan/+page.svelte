<script lang="ts">
	import { resolve } from '$app/paths';
	import { supabase } from '../../lib/supabase';
	import { sesi } from '../../lib/sesi.svelte';

	type Pilihan = { id: number; nama: string };
	type Tarif = { tujuan_id: number; jenis_id: number; harga: number };

	let jenisList = $state<Pilihan[]>([]);
	let tujuanList = $state<Pilihan[]>([]);
	let tarifList = $state<Tarif[]>([]);
	let profilLengkap = $state<boolean | null>(null);

	let jenisId = $state('');
	let tujuanId = $state('');
	let tujuanLain = $state('');
	let jumlah = $state('');
	let berangkat = $state('');
	let kembali = $state('');
	let keperluan = $state('');
	let file = $state<File | null>(null);

	let pesan = $state('');
	let mengirim = $state(false);
	let terkirim = $state(false);

	// Estimasi tarif muncul otomatis begitu tujuan dan kendaraan dipilih
	let estimasi = $derived(
		tarifList.find((t) => t.tujuan_id === Number(tujuanId) && t.jenis_id === Number(jenisId))?.harga
	);

	// Data pilihan diambil sekali saat halaman dibuka
	$effect(() => {
		supabase
			.from('jenis_kendaraan')
			.select('id, nama')
			.order('id')
			.then(({ data }) => (jenisList = data ?? []));
		supabase
			.from('tujuan')
			.select('id, nama')
			.order('nama')
			.then(({ data }) => (tujuanList = data ?? []));
		supabase
			.from('tarif')
			.select('tujuan_id, jenis_id, harga')
			.then(({ data }) => (tarifList = data ?? []));
	});

	// Cek apakah profil user sudah lengkap
	$effect(() => {
		const user = sesi.user;
		if (!user) return;
		supabase
			.from('profiles')
			.select('nama, nim, no_hp')
			.eq('id', user.id)
			.single()
			.then(({ data }) => {
				profilLengkap = !!(data?.nama && data?.nim && data?.no_hp);
			});
	});

	async function kirim(e: SubmitEvent) {
		e.preventDefault();
		if (!sesi.user) return;
		pesan = '';

		if (!jenisId || !jumlah || !berangkat || !kembali || !keperluan.trim()) {
			pesan = 'Lengkapi semua kolom yang wajib.';
			return;
		}
		if (!tujuanId && !tujuanLain.trim()) {
			pesan = 'Pilih tujuan, atau tulis tujuan lain.';
			return;
		}
		if (new Date(kembali) < new Date(berangkat)) {
			pesan = 'Tanggal kembali tidak boleh sebelum tanggal berangkat.';
			return;
		}
		if (!file) {
			pesan = 'Izin DKP wajib diunggah.';
			return;
		}
		if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
			pesan = 'Izin DKP harus berupa PDF, JPG, atau PNG.';
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			pesan = 'Ukuran file maksimal 5 MB.';
			return;
		}

		mengirim = true;

		// 1. Unggah izin DKP ke Storage (folder per user)
		const path = `${sesi.user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
		const unggah = await supabase.storage.from('dokumen').upload(path, file);
		if (unggah.error) {
			pesan = 'Izin DKP gagal diunggah: ' + unggah.error.message;
			mengirim = false;
			return;
		}

		// 2. Simpan pemesanan
		const { data, error } = await supabase
			.from('pemesanan')
			.insert({
				mahasiswa_id: sesi.user.id,
				jenis_id: Number(jenisId),
				tujuan_id: tujuanId ? Number(tujuanId) : null,
				tujuan_lain: tujuanLain.trim() || null,
				keperluan: keperluan.trim(),
				jumlah_penumpang: Number(jumlah),
				tgl_berangkat: new Date(berangkat).toISOString(),
				tgl_kembali: new Date(kembali).toISOString()
			})
			.select('id')
			.single();

		if (error || !data) {
			pesan = 'Pemesanan gagal disimpan: ' + (error?.message ?? 'tidak diketahui');
			mengirim = false;
			return;
		}

		// 3. Catat dokumennya, terhubung ke pemesanan tadi
		await supabase
			.from('dokumen')
			.insert({ pemesanan_id: data.id, jenis: 'izin_dkp', file_path: path });

		mengirim = false;
		terkirim = true;
	}

	const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');
</script>

<main>
	<a href={resolve('/')}>← Kembali</a>
	<h1>Pesan kendaraan</h1>

	{#if !sesi.siap}
		<p>Memeriksa login…</p>
	{:else if !sesi.user}
		<p>Silakan masuk dengan Google dulu untuk memesan.</p>
	{:else if profilLengkap === false}
		<p>
			Lengkapi profilmu dulu (nama, NIM, nomor HP) di
			<a href={resolve('/profil')}>halaman Profil</a>.
		</p>
	{:else if terkirim}
		<p class="ok">Pengajuan terkirim. Staf transportasi akan memeriksa izin DKP-mu.</p>
	{:else}
		<form onsubmit={kirim}>
			<label>
				Jenis kendaraan
				<select bind:value={jenisId} required>
					<option value="">Pilih jenis</option>
					{#each jenisList as j (j.id)}<option value={String(j.id)}>{j.nama}</option>{/each}
				</select>
			</label>

			<label>
				Tujuan
				<select bind:value={tujuanId}>
					<option value="">Tujuan lain (tulis di bawah)</option>
					{#each tujuanList as t (t.id)}<option value={String(t.id)}>{t.nama}</option>{/each}
				</select>
			</label>

			{#if !tujuanId}
				<label>Tujuan lain <input bind:value={tujuanLain} /></label>
			{/if}

			{#if estimasi}
				<p class="estimasi">
					Estimasi tarif: <strong>{rupiah(estimasi)}</strong> (belum termasuk tol)
				</p>
			{/if}

			<label>Jumlah penumpang <input type="number" min="1" bind:value={jumlah} required /></label>
			<label>Berangkat <input type="datetime-local" bind:value={berangkat} required /></label>
			<label>Kembali <input type="datetime-local" bind:value={kembali} required /></label>
			<label>Keperluan <textarea rows="3" bind:value={keperluan} required></textarea></label>

			<label>
				Izin DKP (PDF, JPG, atau PNG, maksimal 5 MB)
				<input
					type="file"
					accept=".pdf,.jpg,.jpeg,.png"
					onchange={(e) => (file = e.currentTarget.files?.[0] ?? null)}
					required
				/>
			</label>

			<button type="submit" disabled={mengirim}>
				{mengirim ? 'Mengirim…' : 'Kirim pemesanan'}
			</button>
			{#if pesan}<p class="error">{pesan}</p>{/if}
		</form>
	{/if}
</main>

<style>
	main {
		max-width: 560px;
		margin: auto;
		padding: 1.5rem 1rem 3rem;
		color: #0f2a4a;
	}
	form {
		display: grid;
		gap: 1rem;
		margin-top: 1rem;
	}
	label {
		display: grid;
		gap: 0.3rem;
		font-weight: 600;
	}
	input,
	select,
	textarea {
		padding: 0.6rem;
		font: inherit;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
	}
	button {
		background: #0b3d91;
		color: white;
		border: 0;
		border-radius: 8px;
		padding: 0.7rem;
		font: inherit;
		cursor: pointer;
	}
	.estimasi {
		background: #dbe7f7;
		padding: 0.6rem 0.8rem;
		border-radius: 8px;
		margin: 0;
	}
	.error {
		color: #b3261e;
		margin: 0;
	}
	.ok {
		background: #e4f2ea;
		color: #1f7a4d;
		padding: 0.8rem;
		border-radius: 8px;
	}
</style>
