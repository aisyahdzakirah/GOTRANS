<script lang="ts">
	import { onMount } from 'svelte';
	import { supabase } from '../lib/supabase';

	let daftar = $state<{ id: number; nama: string }[]>([]);
	let pesanError = $state('');

	onMount(async () => {
		const { data, error } = await supabase.from('tujuan').select('id, nama').order('nama');
		if (error) pesanError = error.message;
		daftar = data ?? [];
	});
</script>

{#if pesanError}<p>Error: {pesanError}</p>{/if}

<h1>GOTRANS</h1>
<h2>Daftar tujuan ({daftar.length})</h2>
<ul>
	{#each daftar as t (t.id)}
		<li>{t.nama}</li>
	{/each}
</ul>