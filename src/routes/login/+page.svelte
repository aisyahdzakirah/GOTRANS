<script lang="ts">
	import { resolve } from '$app/paths';
	import AuthLayout from '../../lib/komponen/AuthLayout.svelte';
	import { masukEmail, masukGoogle, terjemahkanGalat } from '../../lib/sesi.svelte';

	let email = $state('');
	let sandi = $state('');
	let lihat = $state(false);
	let memproses = $state(false);
	let pesan = $state('');

	// Setelah berhasil masuk, layout otomatis memindahkan pengguna ke beranda
	async function masuk(e: SubmitEvent) {
		e.preventDefault();
		pesan = '';
		memproses = true;
		const { error } = await masukEmail(email, sandi);
		if (error) pesan = terjemahkanGalat(error.message);
		memproses = false;
	}

	async function lewatGoogle() {
		pesan = '';
		memproses = true;
		const { error } = await masukGoogle();
		if (error) {
			pesan = terjemahkanGalat(error.message);
			memproses = false;
		}
	}
</script>

<AuthLayout judul="Masuk ke Akun Anda" sub="Silakan masuk untuk mengajukan peminjaman kendaraan">
	<form onsubmit={masuk}>
		<label>
			Email
			<input
				type="email"
				bind:value={email}
				placeholder="nama@email.com"
				autocomplete="email"
				required
			/>
		</label>

		<div class="sandi-bungkus">
			<label>
				Kata sandi
				<input
					type={lihat ? 'text' : 'password'}
					bind:value={sandi}
					placeholder="Masukkan kata sandi"
					autocomplete="current-password"
					required
				/>
			</label>
			<button type="button" class="lihat" onclick={() => (lihat = !lihat)} aria-pressed={lihat}>
				{lihat ? 'Sembunyikan' : 'Tampilkan'}
			</button>
		</div>

		{#if pesan}<p class="galat" role="alert">{pesan}</p>{/if}

		<button class="btn btn-utama" type="submit" disabled={memproses}>
			{memproses ? 'Memproses…' : 'Masuk'}
		</button>
	</form>

	<p class="pindah">Belum memiliki akun? <a href={resolve('/daftar')}>Buat akun</a></p>

	<div class="pisah">atau</div>

	<button class="google" type="button" onclick={lewatGoogle} disabled={memproses}>
		<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
			<path
				fill="#EA4335"
				d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
			/>
			<path
				fill="#4285F4"
				d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
			/>
			<path
				fill="#FBBC05"
				d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
			/>
			<path
				fill="#34A853"
				d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
			/>
		</svg>
		Masuk dengan Google
	</button>
</AuthLayout>
