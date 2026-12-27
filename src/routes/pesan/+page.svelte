<script lang="ts">
	import { resolve } from '$app/paths';
	import { sesi } from '../../lib/sesi.svelte';
	import { rupiah } from '../../lib/format';
	import Banner from '../../lib/komponen/Banner.svelte';
	import {
		ajukanPemesanan,
		muatPilihanForm,
		profilSiapMemesan,
		type Pilihan,
		type TarifBaris
	} from '../../lib/layanan/pemesanan';

	// Tanggal hari ini menurut jam perangkat, untuk batas minimal pilihan tanggal
	const hariIni = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
		.toISOString()
		.slice(0, 10);

	let jenisList = $state<Pilihan[]>([]);
	let tujuanList = $state<Pilihan[]>([]);
	let tarifList = $state<TarifBaris[]>([]);
	let profilLengkap = $state<boolean | null>(null);

	let jenisId = $state('');
	let tujuanId = $state('');
	let tujuanLain = $state('');
	let jumlah = $state('');
	let tglBerangkat = $state('');
	let jamBerangkat = $state('08:00');
	let tglKembali = $state('');
	let jamKembali = $state('17:00');
	let keperluan = $state('');
	let file = $state<File | null>(null);

	let pesan = $state('');
	let mengirim = $state(false);
	let terkirim = $state(false);

	let boleh = $derived(sesi.role === 'mahasiswa' || sesi.role === 'admin');

	// Estimasi tarif muncul otomatis begitu tujuan dan kendaraan dipilih
	let estimasi = $derived(
		tarifList.find((t) => t.tujuan_id === Number(tujuanId) && t.jenis_id === Number(jenisId))?.harga
	);

	$effect(() => {
		muatPilihanForm()
			.then((p) => {
				jenisList = p.jenis;
				tujuanList = p.tujuan;
				tarifList = p.tarif;
			})
			.catch((e) => (pesan = 'Pilihan belum dapat dimuat: ' + e.message));
	});

	$effect(() => {
		const user = sesi.user;
		if (!user) return;
		profilSiapMemesan(user.id, sesi.role)
			.then((ok) => (profilLengkap = ok))
			.catch(() => (profilLengkap = false));
	});

	// Tanggal kembali otomatis mengikuti tanggal berangkat bila belum diisi
	function setelahBerangkat() {
		if (!tglKembali || tglKembali < tglBerangkat) tglKembali = tglBerangkat;
	}

	function ulangi() {
		jenisId = tujuanId = tujuanLain = jumlah = keperluan = '';
		tglBerangkat = tglKembali = '';
		jamBerangkat = '08:00';
		jamKembali = '17:00';
		file = null;
		pesan = '';
		terkirim = false;
	}

	async function kirim(e: SubmitEvent) {
		e.preventDefault();
		if (!sesi.user) return;
		pesan = '';

		if (!jenisId || !jumlah || !tglBerangkat || !tglKembali || !keperluan.trim()) {
			pesan = 'Lengkapi semua kolom yang wajib.';
			return;
		}
		if (!tujuanId && !tujuanLain.trim()) {
			pesan = 'Pilih tujuan, atau tulis tujuan lain.';
			return;
		}
		const berangkat = new Date(`${tglBerangkat}T${jamBerangkat || '08:00'}`);
		const kembali = new Date(`${tglKembali}T${jamKembali || '17:00'}`);
		if (berangkat < new Date()) {
			pesan = 'Waktu berangkat sudah lewat. Pilih jadwal yang akan datang.';
			return;
		}
		if (kembali < berangkat) {
			pesan = 'Waktu kembali tidak boleh sebelum waktu berangkat.';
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
		try {
			await ajukanPemesanan(
				sesi.user.id,
				{
					jenisId: Number(jenisId),
					tujuanId: tujuanId ? Number(tujuanId) : null,
					tujuanLain: tujuanLain.trim() || null,
					jumlah: Number(jumlah),
					berangkat,
					kembali,
					keperluan: keperluan.trim(),
					estimasi: estimasi ?? null
				},
				file
			);
			terkirim = true;
		} catch (err) {
			pesan = err instanceof Error ? err.message : 'Pengajuan gagal dikirim.';
		}
		mengirim = false;
	}
</script>

<svelte:head><title>Pengajuan · Transportasi UNIDA Gontor</title></svelte:head>

<Banner judul="Pengajuan Kendaraan" sub="Isi data perjalanan dan unggah izin DKP" />

<main class="wrap naik">
	{#if !sesi.siap}
		<div class="kartu"><p class="redup">Memuat…</p></div>
	{:else if !boleh}
		<div class="kartu"><p class="galat">Pengajuan kendaraan hanya untuk mahasiswa.</p></div>
	{:else if profilLengkap === false}
		<div class="kartu">
			<h2>Lengkapi profil Anda dulu</h2>
			<p class="redup">
				Staf perlu data diri Anda untuk menghubungi dan memverifikasi pengajuan.
				{sesi.role === 'mahasiswa' ? 'Nama, NIM, dan nomor HP' : 'Nama dan nomor HP'} wajib diisi.
			</p>
			<a class="btn btn-aksen" href={resolve('/profil')}>Lengkapi profil</a>
		</div>
	{:else if terkirim}
		<div class="kartu">
			<h2>Pengajuan terkirim</h2>
			<p class="sukses" role="status">
				Staf transportasi akan memeriksa izin DKP Anda. Statusnya dapat dipantau di beranda dan
				halaman Riwayat.
			</p>
			<div class="baris-aksi">
				<a class="btn btn-aksen" href={resolve('/riwayat')}>Lihat riwayat</a>
				<button class="btn btn-garis" onclick={ulangi}>Ajukan lagi</button>
			</div>
		</div>
	{:else}
		<form class="kartu grid" onsubmit={kirim}>
			<section class="bagian">
				<h3>1. Kendaraan dan tujuan</h3>
				<div class="dua">
					<label>
						Jenis kendaraan
						<select bind:value={jenisId} required>
							<option value="">Pilih jenis</option>
							{#each jenisList as j (j.id)}<option value={String(j.id)}>{j.nama}</option>{/each}
						</select>
					</label>
					<label>
						Jumlah penumpang
						<input type="number" min="1" bind:value={jumlah} required />
					</label>
				</div>

				<label>
					Tujuan
					<select bind:value={tujuanId}>
						<option value="">Tujuan lain (tulis di bawah)</option>
						{#each tujuanList as t (t.id)}<option value={String(t.id)}>{t.nama}</option>{/each}
					</select>
				</label>
				{#if !tujuanId}
					<label>
						Tujuan lain
						<input bind:value={tujuanLain} placeholder="Tulis nama tempat tujuan" />
					</label>
				{/if}

				<div class="estimasi" class:ada={!!estimasi}>
					{#if estimasi}
						Estimasi tarif: <strong>{rupiah(estimasi)}</strong> (belum termasuk tol)
					{:else if !tujuanId && jenisId}
						Tarif untuk tujuan lain ditentukan oleh staf.
					{:else}
						Estimasi tarif muncul setelah jenis kendaraan dan tujuan dipilih.
					{/if}
				</div>
			</section>

			<section class="bagian">
				<h3>2. Jadwal perjalanan</h3>
				<div class="dua">
					<label>
						Tanggal berangkat
						<input
							type="date"
							min={hariIni}
							bind:value={tglBerangkat}
							onchange={setelahBerangkat}
							required
						/>
					</label>
					<label>
						Jam berangkat
						<input type="time" bind:value={jamBerangkat} required />
					</label>
				</div>
				<div class="dua">
					<label>
						Tanggal kembali
						<input type="date" min={tglBerangkat || hariIni} bind:value={tglKembali} required />
					</label>
					<label>
						Jam kembali
						<input type="time" bind:value={jamKembali} required />
					</label>
				</div>
				<label>
					Keperluan
					<textarea
						rows="3"
						bind:value={keperluan}
						placeholder="Jelaskan tujuan dan kegiatan perjalanan"
						required></textarea>
				</label>
			</section>

			<section class="bagian">
				<h3>3. Dokumen perizinan</h3>
				<label>
					Izin DKP (PDF, JPG, atau PNG, maksimal 5 MB)
					<input
						type="file"
						accept=".pdf,.jpg,.jpeg,.png"
						onchange={(e) => (file = e.currentTarget.files?.[0] ?? null)}
						required
					/>
				</label>
			</section>

			{#if pesan}<p class="galat" role="alert">{pesan}</p>{/if}

			<button class="btn btn-aksen" type="submit" disabled={mengirim}>
				{mengirim ? 'Mengirim…' : 'Kirim pengajuan'}
			</button>
		</form>
	{/if}
</main>

<style>
	form.kartu {
		max-width: 680px;
		margin-inline: auto;
		gap: 1.4rem;
	}
	.bagian {
		display: grid;
		gap: 0.9rem;
	}
	.bagian h3 {
		margin: 0;
		font-size: 1rem;
		color: var(--navy);
		padding-bottom: 0.4rem;
		border-bottom: 1px solid var(--garis);
	}
	.estimasi {
		padding: 0.7rem 0.9rem;
		border-radius: 10px;
		background: #f3f6fb;
		color: var(--redup);
		font-size: 0.9rem;
	}
	.estimasi.ada {
		background: var(--biru-muda);
		color: var(--navy);
		font-size: 1rem;
	}
</style>
