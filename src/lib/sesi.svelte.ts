import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Menyimpan siapa yang sedang login dan perannya. Dipakai bersama oleh semua halaman.
export const sesi = $state<{ user: User | null; role: string | null; siap: boolean }>({
	user: null,
	role: null,
	siap: false
});

async function muatUser(user: User | null) {
	sesi.user = user;
	if (!user) {
		sesi.role = null;
		return;
	}
	const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
	sesi.role = data?.role ?? null;
}

export async function mulaiSesi() {
	const { data } = await supabase.auth.getSession();
	await muatUser(data.session?.user ?? null);
	sesi.siap = true;

	// Dipanggil otomatis setiap kali user masuk atau keluar
	supabase.auth.onAuthStateChange((_event, session) => {
		// setTimeout: menghindari kebuntuan saat memanggil Supabase di dalam callback ini
		setTimeout(() => muatUser(session?.user ?? null), 0);
	});
}

export function masukGoogle() {
	return supabase.auth.signInWithOAuth({
		provider: 'google',
		options: { redirectTo: location.origin }
	});
}

export function keluar() {
	return supabase.auth.signOut();
}
