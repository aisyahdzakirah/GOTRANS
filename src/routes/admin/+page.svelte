<script lang="ts">
	import { resolve } from '$app/paths';
	import { supabase } from '../../lib/supabase';
	import { sesi } from '../../lib/sesi.svelte';

	type Profil = {
		id: string;
		nama: string | null;
		email: string | null;
		nim: string | null;
		role: string;
	};
	type Kendaraan = { id: number; nama: string; plat: string | null; status: string };
	type Driver = { id: number; nama: string; no_hp: string | null; profile_id: string | null };
	type Jenis = { id: number; nama: string };

	const peranList = ['mahasiswa', 'staf', 'driver', 'admin'];
	const statusList = ['tersedia', 'perawatan', 'nonaktif'];

	let profilList = $state<Profil[]>([]);
	let kendaraanList = $state<Kendaraan[]>([]);
	let driverList = $state<Driver[]>([]);
	let jenisList = $state<Jenis[]>([]);
	let pesan = $state('');

	let kJenis = $state('');
	let kNama = $state('');
	let kPlat = $state('');
	let kKapasitas = $state('');
	let dNama = $state('');
	let dHp = $state('');

	let boleh = $derived(sesi.role === 'admin');

	async function muat() {
		const p = await supabase.from('profiles').select('id, nama, email, nim, role').order('nama');
		profilList = p.data ?? [];
		const k = await supabase.from('kendaraan').select('id, nama, plat, status').order('nama');
		kendaraanList = k.data ?? [];
		const d = await supabase.from('driver').select('id, nama, no_hp, profile_id').order('nama');
		driverList = d.data ?? [];
		const j = await supabase.from('jenis_kendaraan').select('id, nama').order('id');
		jenisList = j.data ?? [];
	}

	$effect(() => {
		if (boleh) muat();
	});

	// Satu fungsi kecil untuk semua perubahan: jalankan, tampilkan error bila ada, lalu muat ulang
	async function jalankan(aksi: PromiseLike<{ error: { message: string } | null }>) {
		const { error } = await aksi;
		pesan = error ? 'Gagal: ' + error.message : '';
		await muat();
	}

	const ubahPeran = (id: string, role: string) =>
		jalankan(supabase.from('profiles').update({ role }).eq('id', id));

	const ubahStatus = (id: number, status: string) =>
		jalankan(supabase.from('kendaraan').update({ status }).eq('id', id));

	const hubungkanDriver = (id: number, profileId: string) =>
		jalankan(
			supabase
				.from('driver')
				.update({ profile_id: profileId || null })
				.eq('id', id)
		);

	async function tambahKendaraan(e: SubmitEvent) {
		e.preventDefault();
		if (!kJenis || !kNama.trim()) {
			pesan = 'Pilih jenis dan isi nama kendaraan.';
			return;
		}
		await jalankan(
			supabase.from('kendaraan').insert({
				jenis_id: Number(kJenis),
				nama: kNama.trim(),
				plat: kPlat.trim() || null,
				kapasitas: kKapasitas ? Number(kKapasitas) : null
			})
		);
		kNama = kPlat = kKapasitas = '';
	}

	async function tambahDriver(e: SubmitEvent) {
		e.preventDefault();
		if (!dNama.trim()) {
			pesan = 'Isi nama driver.';
			return;
		}
		await jalankan(
			supabase.from('driver').insert({ nama: dNama.trim(), no_hp: dHp.trim() || null })
		);
		dNama = dHp = '';
	}
</script>

<main>
	<a href={resolve('/')}>← Kembali</a>
	<h1>Admin</h1>

	{#if !sesi.siap}
		<p>Memeriksa login…</p>
	{:else if !boleh}
		<p>Halaman ini khusus admin.</p>
	{:else}
		{#if pesan}<p class="error">{pesan}</p>{/if}

		<section>
			<h2>Pengguna dan peran</h2>
			{#each profilList as p (p.id)}
				<div class="baris">
					<span>{p.nama ?? p.email} {p.nim ? `· ${p.nim}` : ''}</span>
					<select value={p.role} onchange={(e) => ubahPeran(p.id, e.currentTarget.value)}>
						{#each peranList as r (r)}<option value={r}>{r}</option>{/each}
					</select>
				</div>
			{/each}
		</section>

		<section>
			<h2>Kendaraan</h2>
			{#each kendaraanList as k (k.id)}
				<div class="baris">
					<span>{k.nama} {k.plat ? `(${k.plat})` : ''}</span>
					<select value={k.status} onchange={(e) => ubahStatus(k.id, e.currentTarget.value)}>
						{#each statusList as s (s)}<option value={s}>{s}</option>{/each}
					</select>
				</div>
			{/each}
			<form onsubmit={tambahKendaraan} class="aksi">
				<select bind:value={kJenis}>
					<option value="">Jenis</option>
					{#each jenisList as j (j.id)}<option value={String(j.id)}>{j.nama}</option>{/each}
				</select>
				<input placeholder="Nama, misal Elf 1" bind:value={kNama} />
				<input placeholder="Plat nomor" bind:value={kPlat} />
				<input type="number" placeholder="Kapasitas" bind:value={kKapasitas} />
				<button type="submit">Tambah kendaraan</button>
			</form>
		</section>

		<section>
			<h2>Driver</h2>
			{#each driverList as d (d.id)}
				<div class="baris">
					<span>{d.nama} {d.no_hp ? `· ${d.no_hp}` : ''}</span>
					<select
						value={d.profile_id ?? ''}
						onchange={(e) => hubungkanDriver(d.id, e.currentTarget.value)}
					>
						<option value="">Belum dihubungkan ke akun</option>
						{#each profilList as p (p.id)}<option value={p.id}>{p.nama ?? p.email}</option>{/each}
					</select>
				</div>
			{/each}
			<form onsubmit={tambahDriver} class="aksi">
				<input placeholder="Nama driver" bind:value={dNama} />
				<input placeholder="Nomor HP" bind:value={dHp} />
				<button type="submit">Tambah driver</button>
			</form>
		</section>
	{/if}
</main>

<style>
	main {
		max-width: 760px;
		margin: auto;
		padding: 1.5rem 1rem 3rem;
		color: #0f2a4a;
	}
	section {
		background: white;
		border: 1px solid #c7d7ea;
		border-radius: 8px;
		padding: 1rem;
		margin-top: 1rem;
	}
	h2 {
		margin: 0 0 0.6rem;
	}
	.baris {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.8rem;
		padding: 0.4rem 0;
		border-bottom: 1px solid #eef4fb;
	}
	.aksi {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.8rem;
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
		min-width: 120px;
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
	.error {
		color: #b3261e;
	}
</style>
