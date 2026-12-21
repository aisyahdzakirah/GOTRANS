import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Menyimpan siapa yang sedang login. Dipakai bersama oleh semua halaman.
export const sesi = $state<{ user: User | null; siap: boolean }>({
	user: null,
	siap: false
});

export async function mulaiSesi() {
	const { data } = await supabase.auth.getSession();
	sesi.user = data.session?.user ?? null;
	sesi.siap = true;

	// Dipanggil otomatis setiap kali user masuk atau keluar
	supabase.auth.onAuthStateChange((_event, session) => {
		sesi.user = session?.user ?? null;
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
