<script lang="ts">
	import { resolve } from '$app/paths';
	import { sesi } from '../../lib/sesi.svelte';
	import { labelStatus, rupiah, waktu, warnaAvatar } from '../../lib/format';
	import Banner from '../../lib/komponen/Banner.svelte';
	import {
		alasanBentrok,
		cariPesananSerupa,
		cekBentrok,
		linkWaDriver,
		linkWaTugas,
		muatPengajuan,
		muatPilihan,
		profilStaf,
		setujui,
		tolak,
		urlDokumen,
		type Pengajuan,
		type PilihanDriver,
		type PilihanKendaraan
	} from '../../lib/layanan/verifikasi';

	type Tab = 'menunggu' | 'terjadwal' | 'arsip';
	const kelompok: Record<Tab, string[]> = {
		menunggu: ['diajukan'],
		terjadwal: ['dijadwalkan', 'berjalan'],
		arsip: ['selesai', 'ditolak', 'dibatalkan']
	};
	const namaTab: Record<Tab, string> = {
		menunggu: 'Menunggu verifikasi',
		terjadwal: 'Terjadwal',
		arsip: 'Arsip'
	};
	let boleh = $derived(sesi.role === 'staf' || sesi.role === 'admin');
	let profilLengkap = $state<boolean | null>(null);
	let daftar = $state<Pengajuan[]>([]);
	let kendaraan = $state<PilihanKendaraan[]>([]);
	let driver = $state<PilihanDriver[]>([]);
	let memuat = $state(true);
	let tab = $state<Tab>('menunggu');
	let buka = $state<number | null>(null);
	let form = $state<Record<number, { kendaraan: string; driver: string; alasan: string }>>({});
	let galat = $state('');
	let sukses = $state('');
	let sibuk = $state(false);
	let bukaWa = $state(true);

	let tampil = $derived(daftar.filter((p) => kelompok[tab].includes(p.status)));
	// Pengajuan menunggu yang waktunya bertumpuk dengan pesanan lain berjenis sama
	let jumlahBentrok = $derived(
		daftar.filter((p) => {
			if (p.status !== 'diajukan') return false;
			const b = cariPesananSerupa(p, daftar, kendaraan);
			return b.disetujui.length + b.menunggu.length > 0;
		}).length
	);
	const jumlah = (t: Tab) => daftar.filter((p) => kelompok[t].includes(p.status)).length;

	async function muat() {
		try {
			const [p, pilihan] = await Promise.all([muatPengajuan(), muatPilihan()]);
			daftar = p;
			kendaraan = pilihan.kendaraan;
			driver = pilihan.driver;
			for (const x of p) form[x.id] ??= { kendaraan: '', driver: '', alasan: '' };
		} catch (e) {
			galat = e instanceof Error ? e.message : 'Data belum dapat dimuat.';
		}
		memuat = false;
	}

	$effect(() => {
		const user = sesi.user;
		if (!boleh || !user) return;
		// Staf wajib melengkapi nama dan jabatan sebelum memverifikasi
		if (sesi.role === 'staf') {
			profilStaf(user.id)
				.then((p) => (profilLengkap = !!(p.nama?.trim() && p.jabatan?.trim())))
				.catch((e) => {
					galat = 'Profil belum dapat diperiksa: ' + e.message;
					profilLengkap = true;
				});
		} else {
			profilLengkap = true;
		}
		muat();
	});

	const kendaraanUntuk = (p: Pengajuan) => kendaraan.filter((k) => k.jenis_id === p.jenis_id);
	const tidakTersedia = (k: PilihanKendaraan) => ['perawatan', 'nonaktif'].includes(k.status);

	// Membuka panel proses dengan alasan penolakan yang sudah terisi
	function siapkanTolakBentrok(p: Pengajuan) {
		buka = p.id;
		form[p.id].alasan = alasanBentrok(p);
	}

	function pilihTab(t: Tab) {
		tab = t;
		buka = null;
		galat = '';
		sukses = '';
	}

	async function lihatDokumen(path: string) {
		galat = '';
		// Jendela dibuka dulu agar tidak diblokir browser, alamatnya diisi setelah siap
		const w = window.open('', '_blank');
		try {
			const url = await urlDokumen(path);
			if (w) {
				w.opener = null;
				w.location.href = url;
			}
		} catch (e) {
			w?.close();
			galat = 'Dokumen belum dapat dibuka: ' + (e instanceof Error ? e.message : '');
		}
	}

	async function proses(p: Pengajuan, aksi: 'setuju' | 'tolak') {
		galat = '';
		sukses = '';
		const f = form[p.id];
		if (aksi === 'setuju') {
			if (!f.kendaraan || !f.driver) {
				galat = 'Pilih kendaraan dan driver dulu.';
				return;
			}
		} else if (!f.alasan.trim()) {
			galat = 'Tulis alasan penolakan agar pemohon tahu penyebabnya.';
			return;
		}

		// Jendela WhatsApp dibuka saat tombol diklik agar tidak diblokir browser;
		// isinya diisi setelah pengajuan berhasil disetujui.
		const w = aksi === 'setuju' && bukaWa ? window.open('', '_blank') : null;

		sibuk = true;
		try {
			if (aksi === 'setuju') {
				const bentrok = await cekBentrok(p, Number(f.kendaraan), Number(f.driver));
				if (bentrok) {
					galat = bentrok;
					w?.close();
					sibuk = false;
					return;
				}
				await setujui(p.id, Number(f.kendaraan), Number(f.driver));
				sukses = 'Pengajuan disetujui dan dijadwalkan.';
				if (w) {
					const url = linkWaTugas(
						p,
						driver.find((d) => d.id === Number(f.driver)) ?? null,
						kendaraan.find((k) => k.id === Number(f.kendaraan)) ?? null
					);
					if (url) {
						w.opener = null;
						w.location.href = url;
						sukses += ' WhatsApp driver terbuka, tinggal tekan Kirim.';
					} else {
						w.close();
						sukses += ' Nomor WhatsApp driver belum terisi.';
					}
				}
			} else {
				await tolak(p.id, f.alasan.trim());
				sukses = 'Pengajuan ditolak.';
			}
			buka = null;
			await muat();
		} catch (e) {
			w?.close();
			galat = e instanceof Error ? e.message : 'Gagal memproses pengajuan.';
		}
		sibuk = false;
	}
</script>

<svelte:head><title>Verifikasi · Transportasi UNIDA Gontor</title></svelte:head>

<Banner judul="Verifikasi Pengajuan" sub="Periksa dokumen perizinan, lalu setujui atau tolak" />

<main class="wrap naik">
	{#if !sesi.siap || (boleh && memuat)}
		<div class="kartu"><p class="redup">Memuat…</p></div>
	{:else if !boleh}
		<div class="kartu"><p class="galat">Halaman ini khusus staf transportasi.</p></div>
	{:else if profilLengkap === false}
		<div class="kartu">
			<h2>Lengkapi profil Anda dulu</h2>
			<p class="redup">
				Nama dan jabatan di bagian transportasi wajib diisi sebelum Anda dapat memverifikasi
				pengajuan.
			</p>
			<a class="btn btn-aksen" href={resolve('/profil')}>Lengkapi profil</a>
		</div>
	{:else}
		<div class="stat-grid">
			<div class="stat"><span>Menunggu verifikasi</span><strong>{jumlah('menunggu')}</strong></div>
			<div class="stat"><span>Terjadwal</span><strong>{jumlah('terjadwal')}</strong></div>
			<div class="stat">
				<span>Perlu perhatian (jadwal bertumpuk)</span><strong>{jumlahBentrok}</strong>
			</div>
			<div class="stat"><span>Arsip</span><strong>{jumlah('arsip')}</strong></div>
		</div>

		<div class="kartu">
			<div class="tabs" role="tablist">
				{#each Object.keys(kelompok) as t (t)}
					<button
						class="tab"
						class:aktif={tab === t}
						role="tab"
						aria-selected={tab === t}
						onclick={() => pilihTab(t as Tab)}>{namaTab[t as Tab]} ({jumlah(t as Tab)})</button
					>
				{/each}
			</div>

			{#if galat}<p class="galat" role="alert">{galat}</p>{/if}
			{#if sukses}<p class="sukses" role="status">{sukses}</p>{/if}

			{#if tampil.length === 0}
				<div class="kosong">Tidak ada pengajuan di kategori ini.</div>
			{/if}

			{#each tampil as p (p.id)}
				<article class="item">
					<h3>
						{p.tujuan?.nama ?? p.tujuan_lain}
						<span class="badge s-{p.status}">{labelStatus[p.status] ?? p.status}</span>
					</h3>
					<p>
						<strong>{p.profiles?.nama ?? 'Tanpa nama'}</strong>
						{#if p.profiles?.nim}· NIM {p.profiles.nim}{/if}
						{#if p.profiles?.no_hp}· {p.profiles.no_hp}{/if}
					</p>
					<p>{p.jenis_kendaraan?.nama} · {p.jumlah_penumpang} penumpang</p>
					<p>{waktu(p.tgl_berangkat)} sampai {waktu(p.tgl_kembali)}</p>
					<p class="redup">Keperluan: {p.keperluan}</p>
					{#if p.estimasi_tarif}
						<p>Estimasi tarif: {rupiah(p.estimasi_tarif)} (belum termasuk tol)</p>
					{/if}

					<div class="baris-aksi">
						{#each p.dokumen as d (d.id)}
							<button class="btn btn-garis btn-kecil" onclick={() => lihatDokumen(d.file_path)}>
								Lihat dokumen {d.jenis.replace('_', ' ')}
							</button>
						{:else}
							<span class="redup">Tidak ada dokumen terunggah.</span>
						{/each}
					</div>

					{#if p.status === 'diajukan'}
						{@const b = cariPesananSerupa(p, daftar, kendaraan)}
						{#if b.disetujui.length > 0 || b.menunggu.length > 0}
							<div class="peringatan" class:penuh={b.penuh} role="alert">
								<strong>
									{b.penuh
										? `Semua unit ${p.jenis_kendaraan?.nama ?? 'kendaraan'} sudah terjadwal pada waktu ini.`
										: 'Ada pesanan lain dengan kendaraan sejenis di waktu yang bertumpuk.'}
								</strong>
								<ul>
									{#each b.disetujui as x (x.id)}
										<li>
											Disetujui: {x.profiles?.nama ?? 'Tanpa nama'} · {x.tujuan?.nama ??
												x.tujuan_lain} · {waktu(x.tgl_berangkat)}
										</li>
									{/each}
									{#each b.menunggu as x (x.id)}
										<li>
											Menunggu: {x.profiles?.nama ?? 'Tanpa nama'} · {x.tujuan?.nama ??
												x.tujuan_lain} · diajukan {waktu(x.created_at)}
										</li>
									{/each}
								</ul>
								<button class="btn btn-bahaya btn-kecil" onclick={() => siapkanTolakBentrok(p)}>
									Tolak: sudah ada yang booking
								</button>
							</div>
						{/if}
						{#if buka === p.id}
							{@const pilihan = kendaraanUntuk(p)}
							<div class="panel">
								<div class="dua">
									<label>
										Kendaraan
										<select bind:value={form[p.id].kendaraan}>
											<option value="">Pilih kendaraan</option>
											{#each pilihan as k (k.id)}
												<option value={String(k.id)} disabled={tidakTersedia(k)}>
													{k.nama}{k.plat ? ' · ' + k.plat : ''}{k.status !== 'tersedia'
														? ' (' + k.status + ')'
														: ''}
												</option>
											{/each}
										</select>
									</label>
									<label>
										Driver
										<select bind:value={form[p.id].driver}>
											<option value="">Pilih driver</option>
											{#each driver as d (d.id)}<option value={String(d.id)}>{d.nama}</option
												>{/each}
										</select>
									</label>
								</div>
								{#if pilihan.length === 0}
									<p class="redup">
										Belum ada kendaraan terdaftar untuk jenis ini. Tambahkan dulu di data kendaraan.
									</p>
								{/if}
								<label class="centang">
									<input type="checkbox" bind:checked={bukaWa} />
									Buka WhatsApp driver setelah disetujui
								</label>
								<button class="btn btn-aksen" disabled={sibuk} onclick={() => proses(p, 'setuju')}
									>Setujui dan jadwalkan</button
								>

								<label>
									Atau tolak dengan alasan
									<textarea
										rows="2"
										bind:value={form[p.id].alasan}
										placeholder="Contoh: izin DKP belum lengkap"></textarea>
								</label>
								<button class="btn btn-bahaya" disabled={sibuk} onclick={() => proses(p, 'tolak')}
									>Tolak pengajuan</button
								>
							</div>
						{:else}
							<div class="baris-aksi">
								<button class="btn" onclick={() => (buka = p.id)}>Proses pengajuan</button>
							</div>
						{/if}
					{:else if p.kendaraan || p.driver}
						<div class="armada">
							{#if p.kendaraan}
								<p class="redup">
									{p.kendaraan.nama}{p.kendaraan.plat ? ' · ' + p.kendaraan.plat : ''}
								</p>
							{/if}
							{#if p.driver}
								{@const wa = linkWaDriver(p)}
								<div class="driver">
									<span
										class="avatar"
										style="background: {warnaAvatar(p.driver.nama)}"
										aria-hidden="true">{p.driver.nama[0]}</span
									>
									<span>Driver {p.driver.nama}</span>
									{#if wa && p.status !== 'selesai'}
										<button
											class="btn btn-garis btn-kecil"
											onclick={() => window.open(wa, '_blank', 'noopener')}
											>Hubungi via WhatsApp</button
										>
									{/if}
								</div>
							{/if}
						</div>
					{/if}
					{#if p.alasan_penolakan}<p class="galat">Alasan penolakan: {p.alasan_penolakan}</p>{/if}
				</article>
			{/each}
		</div>
	{/if}
</main>

<style>
	.panel {
		display: grid;
		gap: 0.8rem;
		margin-top: 0.8rem;
		padding: 1rem;
		background: #f5f8fd;
		border: 1px solid var(--garis);
		border-radius: 12px;
	}
	.panel .btn {
		justify-self: start;
	}
	.peringatan {
		display: grid;
		gap: 0.5rem;
		margin-top: 0.8rem;
		padding: 0.8rem 1rem;
		background: #fff7e0;
		border: 1px solid #f0d58a;
		border-left: 5px solid #d99a00;
		border-radius: 10px;
	}
	.peringatan.penuh {
		background: #fdecea;
		border-color: #f3b8b2;
		border-left-color: #b3261e;
	}
	.peringatan ul {
		margin: 0;
		padding-left: 1.1rem;
		font-size: 0.88rem;
	}
	.peringatan .btn {
		justify-self: start;
	}
	.centang {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 500;
	}
	.centang input {
		width: auto;
	}
	.driver {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}
	.avatar {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		color: #fff;
		display: grid;
		place-items: center;
		font-weight: 700;
	}
	@media (prefers-reduced-motion: reduce) {
		* {
			transition: none;
		}
	}
</style>
