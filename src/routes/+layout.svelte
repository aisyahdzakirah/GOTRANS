<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { sesi, mulaiSesi, masukGoogle, keluar } from '../lib/sesi.svelte';
	import { resolve } from '$app/paths';
	let { children } = $props();

	onMount(mulaiSesi);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="auth">
	{#if !sesi.siap}
		<span>Memeriksa login…</span>
	{:else if sesi.user}
		{#if sesi.role === 'admin'}
			<a href={resolve('/admin')}>Admin</a>
		{/if}
		{#if sesi.role === 'staf' || sesi.role === 'admin'}
			<a href={resolve('/staff')}>Staf</a>
		{/if}
		{#if sesi.role === 'driver' || sesi.role === 'admin'}
			<a href={resolve('/driver')}>Tugas</a>
		{/if}
		<a href={resolve('/riwayat')}>Riwayat</a>
		<a href={resolve('/pesan')}>Pesan</a>
		<a href={resolve('/profil')}>Profil</a>
		<span>Halo, {sesi.user.user_metadata.full_name ?? sesi.user.email}</span>
		<button onclick={keluar}>Keluar</button>
	{:else}
		<button onclick={masukGoogle}>Masuk dengan Google</button>
	{/if}
</div>

{@render children()}

<style>
	.auth {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.8rem;
		padding: 0.5rem 1rem;
		background: #dbe7f7;
		color: #0f2a4a;
		font-size: 0.95rem;
	}
	a {
		color: #0b3d91;
		font-weight: 600;
	}
	button {
		background: #0b3d91;
		color: white;
		border: 0;
		border-radius: 8px;
		padding: 0.45rem 0.9rem;
		font: inherit;
		cursor: pointer;
	}
</style>
