<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { sesi, keluar } from '../sesi.svelte';

	type Item = {
		href:
			'/' | '/tarif' | '/pesan' | '/riwayat' | '/staff' | '/staff/riwayat' | '/driver' | '/admin';
		label: string;
		peran?: string[];
	};

	// Menu yang tampil mengikuti peran pengguna. Mahasiswa melihat empat menu utama.
	const semua: Item[] = [
		{ href: '/', label: 'Beranda' },
		{ href: '/tarif', label: 'Tarif' },
		{ href: '/pesan', label: 'Pengajuan', peran: ['mahasiswa', 'admin'] },
		{ href: '/riwayat', label: 'Riwayat', peran: ['mahasiswa', 'admin'] },
		{ href: '/staff', label: 'Verifikasi', peran: ['staf', 'admin'] },
		{ href: '/staff/riwayat', label: 'Riwayat', peran: ['staf'] },
		{ href: '/driver', label: 'Tugas', peran: ['driver', 'admin'] },
		{ href: '/admin', label: 'Admin', peran: ['admin'] }
	];
	let menu = $derived(
		semua.filter((m) => !m.peran || (sesi.role !== null && m.peran.includes(sesi.role)))
	);

	let terbuka = $state(false);
	let inisial = $derived((sesi.nama.trim()[0] ?? '?').toUpperCase());

	// Hanya satu menu yang menyala: href terpanjang yang cocok dengan alamat saat ini
	let aktifHref = $derived(
		menu
			.filter((m) =>
				m.href === '/'
					? page.url.pathname === '/'
					: page.url.pathname === m.href || page.url.pathname.startsWith(m.href + '/')
			)
			.sort((a, b) => b.href.length - a.href.length)[0]?.href
	);
	const aktif = (href: string) => href === aktifHref;

	// Menu seluler menutup sendiri setelah pindah halaman
	$effect(() => {
		void page.url.pathname;
		terbuka = false;
	});
</script>

<header class="bar">
	<div class="isi">
		<a class="merek" href={resolve('/')}>
			<img src="/logo-unida.png" alt="" width="26" />
			<span>Transportasi UNIDA</span>
		</a>

		<button
			class="hamburger"
			type="button"
			aria-label="Buka menu"
			aria-expanded={terbuka}
			aria-controls="menu-utama"
			onclick={() => (terbuka = !terbuka)}
		>
			<span></span><span></span><span></span>
		</button>

		<div id="menu-utama" class="kanan" class:terbuka>
			<nav aria-label="Menu utama">
				{#each menu as m (m.href)}
					<a
						href={resolve(m.href)}
						class:aktif={aktif(m.href)}
						aria-current={aktif(m.href) ? 'page' : undefined}>{m.label}</a
					>
				{/each}
			</nav>

			<div class="akun">
				<a class="profil" href={resolve('/profil')} aria-label="Profil saya">
					<span class="avatar" aria-hidden="true">{inisial}</span>
					<span class="nama">{sesi.nama}</span>
				</a>
				<button type="button" onclick={keluar}>Keluar</button>
			</div>
		</div>
	</div>
</header>

<style>
	.bar {
		background: var(--navy);
		position: sticky;
		top: 0;
		z-index: 10;
		box-shadow: 0 2px 10px rgba(7, 32, 66, 0.25);
	}
	.isi {
		max-width: 1000px;
		margin: 0 auto;
		padding: 0.6rem 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.merek {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		color: #fff;
		font-weight: 600;
		text-decoration: none;
	}
	.merek img {
		background: #fff;
		border-radius: 6px;
		padding: 2px 3px;
		height: 34px;
		width: auto;
		object-fit: contain;
	}
	.kanan {
		display: flex;
		align-items: center;
		gap: 1.6rem;
	}
	nav {
		display: flex;
		align-items: center;
		gap: 1.3rem;
	}
	nav a {
		color: #cfe0f7;
		text-decoration: none;
		font-size: 0.9rem;
		font-weight: 500;
		padding: 0.3rem 0;
		border-bottom: 2px solid transparent;
	}
	nav a:hover {
		color: #fff;
	}
	nav a.aktif {
		color: #fff;
		border-bottom-color: var(--aksen);
	}
	.akun {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding-left: 1.2rem;
		border-left: 1px solid rgba(255, 255, 255, 0.2);
	}
	.profil {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: #fff;
		text-decoration: none;
		font-size: 0.85rem;
		font-weight: 500;
	}
	.avatar {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: var(--aksen);
		color: #072042;
		display: grid;
		place-items: center;
		font-weight: 700;
	}
	.nama {
		max-width: 130px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.akun button {
		background: rgba(255, 255, 255, 0.12);
		color: #fff;
		border: 0;
		border-radius: 8px;
		padding: 0.4rem 0.9rem;
		font:
			500 0.85rem 'Poppins',
			system-ui,
			sans-serif;
		cursor: pointer;
	}
	.akun button:hover {
		background: rgba(255, 255, 255, 0.22);
	}
	.hamburger {
		display: none;
		background: none;
		border: 0;
		padding: 0.5rem;
		cursor: pointer;
		flex-direction: column;
		gap: 4px;
	}
	.hamburger span {
		display: block;
		width: 22px;
		height: 2px;
		background: #fff;
		border-radius: 2px;
	}
	@media (max-width: 800px) {
		.isi {
			flex-wrap: wrap;
		}
		.hamburger {
			display: flex;
		}
		.kanan {
			display: none;
			flex-direction: column;
			align-items: stretch;
			gap: 0.8rem;
			width: 100%;
			padding-bottom: 0.6rem;
		}
		.kanan.terbuka {
			display: flex;
		}
		nav {
			flex-direction: column;
			align-items: stretch;
			gap: 0;
		}
		nav a {
			padding: 0.6rem 0;
			border-bottom: 1px solid rgba(255, 255, 255, 0.1);
		}
		nav a.aktif {
			border-bottom-color: var(--aksen);
		}
		.akun {
			padding-left: 0;
			border-left: 0;
			justify-content: space-between;
		}
	}
</style>
