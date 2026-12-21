<script lang="ts">
	import { supabase } from '../../lib/supabase';
	import { sesi } from '../../lib/sesi.svelte';
    import { resolve } from '$app/paths';
	let nama = $state('');
	let nim = $state('');
	let noHp = $state('');
	let prodi = $state('');
	let semester = $state('');
	let pesan = $state('');
	let menyimpan = $state(false);

	// Begitu user terdeteksi login, isi form dengan data profilnya
	$effect(() => {
		const user = sesi.user;
		if (!user) return;

		supabase
			.from('profiles')
			.select('nama, nim, no_hp, prodi, semester')
			.eq('id', user.id)
			.single()
			.then(({ data }) => {
				if (!data) return;
				nama = data.nama ?? '';
				nim = data.nim ?? '';
				noHp = data.no_hp ?? '';
				prodi = data.prodi ?? '';
				semester = data.semester ? String(data.semester) : '';
			});
	});

	async function simpan(e: SubmitEvent) {
		e.preventDefault();
		if (!sesi.user) return;

		if (!nama.trim() || !nim.trim() || !noHp.trim()) {
			pesan = 'Nama, NIM, dan nomor HP wajib diisi.';
			return;
		}

		menyimpan = true;
		const { error } = await supabase
			.from('profiles')
			.update({
				nama: nama.trim(),
				nim: nim.trim(),
				no_hp: noHp.trim(),
				prodi: prodi.trim() || null,
				semester: semester ? Number(semester) : null
			})
			.eq('id', sesi.user.id);
		menyimpan = false;

		if (error) {
			pesan =
				error.code === '23505'
					? 'NIM ini sudah dipakai akun lain.'
					: 'Gagal menyimpan: ' + error.message;
		} else {
			pesan = 'Profil tersimpan.';
		}
	}
</script>

<main>
	<a href={resolve('/')}>← Kembali</a>
	<h1>Profil</h1>

	{#if !sesi.siap}
		<p>Memeriksa login…</p>
	{:else if !sesi.user}
		<p>Silakan masuk dengan Google dulu untuk mengisi profil.</p>
	{:else}
		<p class="ket">Nama, NIM, dan nomor HP wajib diisi sebelum kamu bisa memesan kendaraan.</p>

		<form onsubmit={simpan}>
			<label>Nama lengkap <input bind:value={nama} required /></label>
			<label>NIM <input bind:value={nim} required /></label>
			<label>Nomor HP <input type="tel" bind:value={noHp} required /></label>
			<label>Program studi <input bind:value={prodi} /></label>
			<label>Semester <input type="number" min="1" max="14" bind:value={semester} /></label>
			<button type="submit" disabled={menyimpan}>
				{menyimpan ? 'Menyimpan…' : 'Simpan profil'}
			</button>
			{#if pesan}<p class="pesan">{pesan}</p>{/if}
		</form>
	{/if}
</main>

<style>
	main {
		max-width: 520px;
		margin: auto;
		padding: 1.5rem 1rem 3rem;
		color: #0f2a4a;
	}
	.ket {
		color: #5a6f89;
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
	input {
		padding: 0.6rem;
		font-size: 1rem;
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
	.pesan {
		margin: 0;
		font-weight: 600;
	}
</style>