<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { sesi, mulaiSesi } from '../lib/sesi.svelte';
	import Navbar from '../lib/komponen/Navbar.svelte';

	let { children } = $props();

	// Halaman yang boleh dibuka tanpa login. Selain ini, pengguna wajib masuk dulu.
	const halamanAuth = ['/login', '/daftar'];
	let diHalamanAuth = $derived(halamanAuth.includes(page.url.pathname));

	onMount(mulaiSesi);

	$effect(() => {
		if (!sesi.siap) return;
		if (!sesi.user && !diHalamanAuth) goto(resolve('/login'));
		else if (sesi.user && diHalamanAuth) goto(resolve('/'));
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<!-- Halaman masuk dan daftar punya tampilan sendiri, jadi navbar hanya tampil setelah login -->
{#if !sesi.siap}
	<p class="memuat" role="status">Memuat…</p>
{:else if sesi.user && !diHalamanAuth}
	<Navbar />
	{@render children()}
{:else if diHalamanAuth && !sesi.user}
	{@render children()}
{/if}

<style>
	.memuat {
		text-align: center;
		color: var(--redup);
		padding: 4rem 1rem;
	}
</style>
