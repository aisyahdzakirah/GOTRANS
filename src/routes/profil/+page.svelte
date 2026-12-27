<script lang="ts">
	import { supabase } from '../../lib/supabase';
	import { sesi } from '../../lib/sesi.svelte';
	import Banner from '../../lib/komponen/Banner.svelte';

	let nama = $state('');
	let nim = $state('');
	let noHp = $state('');
	let prodi = $state('');
	let semester = $state('');
	let jabatan = $state('');
	let pesan = $state('');
	let berhasil = $state(false);
	let menyimpan = $state(false);

	// Kolom yang ditampilkan mengikuti peran: NIM hanya untuk mahasiswa, jabatan untuk staf dan admin
	let mahasiswa = $derived(sesi.role === 'mahasiswa');
	let perluJabatan = $derived(sesi.role === 'staf' || sesi.role === 'admin');

	// Begitu user terdeteksi login, isi form dengan data profilnya
	$effect(() => {
		const user = sesi.user;
		if (!user) return;

		supabase
			.from('profiles')
			.select('nama, nim, no_hp, prodi, semester, jabatan')
			.eq('id', user.id)
			.single()
			.then(({ data }) => {
				if (!data) return;
				nama = data.nama ?? '';
				nim = data.nim ?? '';
				noHp = data.no_hp ?? '';
				prodi = data.prodi ?? '';
				semester = data.semester ? String(data.semester) : '';
				jabatan = data.jabatan ?? '';
			});
	});

	async function simpan(e: SubmitEvent) {
		e.preventDefault();
		if (!sesi.user) return;
		berhasil = false;

		if (!nama.trim() || !noHp.trim() || (mahasiswa && !nim.trim())) {
			pesan = mahasiswa ? 'Nama, NIM, dan nomor HP wajib diisi.' : 'Nama dan nomor HP wajib diisi.';
			return;
		}
		if (perluJabatan && !jabatan.trim()) {
			pesan = 'Jabatan di bagian transportasi wajib diisi.';
			return;
		}

		const data: Record<string, unknown> = { nama: nama.trim(), no_hp: noHp.trim() };
		if (mahasiswa) {
			data.nim = nim.trim();
			data.prodi = prodi.trim() || null;
			data.semester = semester ? Number(semester) : null;
		}
		if (perluJabatan) data.jabatan = jabatan.trim();

		menyimpan = true;
		const { error } = await supabase.from('profiles').update(data).eq('id', sesi.user.id);
		menyimpan = false;

		if (error) {
			pesan =
				error.code === '23505'
					? 'NIM ini sudah dipakai akun lain.'
					: 'Gagal menyimpan: ' + error.message;
		} else {
			pesan = 'Profil tersimpan.';
			berhasil = true;
			sesi.nama = nama.trim();
		}
	}
</script>

<svelte:head><title>Profil · Transportasi UNIDA Gontor</title></svelte:head>

<Banner judul="Profil Saya" sub="Data ini dipakai staf untuk menghubungi Anda" />

<main class="wrap naik">
	<section class="kartu form-kartu">
		<p class="redup">
			{#if mahasiswa}
				Nama, NIM, dan nomor HP wajib diisi sebelum Anda dapat mengajukan peminjaman kendaraan.
			{:else if perluJabatan}
				Nama dan jabatan wajib diisi sebelum Anda dapat memverifikasi pengajuan.
			{:else}
				Nama dan nomor HP wajib diisi.
			{/if}
		</p>

		<form class="grid" onsubmit={simpan}>
			<label>Nama lengkap <input bind:value={nama} required /></label>
			{#if mahasiswa}
				<label>NIM <input bind:value={nim} required /></label>
			{/if}
			{#if perluJabatan}
				<label>
					Jabatan di bagian transportasi
					<input bind:value={jabatan} placeholder="Contoh: Koordinator Transportasi" required />
				</label>
			{/if}
			<label>Nomor HP <input type="tel" bind:value={noHp} required /></label>
			{#if mahasiswa}
				<div class="dua">
					<label>Program studi <input bind:value={prodi} /></label>
					<label>Semester <input type="number" min="1" max="14" bind:value={semester} /></label>
				</div>
			{/if}

			{#if pesan}
				<p class={berhasil ? 'sukses' : 'galat'} role="status">{pesan}</p>
			{/if}
			<button class="btn" type="submit" disabled={menyimpan}>
				{menyimpan ? 'Menyimpan…' : 'Simpan profil'}
			</button>
		</form>
	</section>
</main>

<style>
	.form-kartu {
		max-width: 560px;
		margin-inline: auto;
	}
</style>
