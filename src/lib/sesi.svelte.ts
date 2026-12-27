import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Menyimpan siapa yang sedang login dan perannya. Dipakai bersama oleh semua halaman.
export const sesi = $state<{
	user: User | null;
	role: string | null;
	nama: string;
	siap: boolean;
}>({
	user: null,
	role: null,
	nama: '',
	siap: false
});

async function muatUser(user: User | null) {
	sesi.user = user;
	if (!user) {
		sesi.role = null;
		sesi.nama = '';
		return;
	}
	const { data } = await supabase.from('profiles').select('role, nama').eq('id', user.id).single();
	sesi.role = data?.role ?? null;
	sesi.nama =
		data?.nama || user.user_metadata?.full_name || user.user_metadata?.name || user.email || '';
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
		options: {
			redirectTo: location.origin,
			// Google selalu menampilkan pilihan akun, jadi banyak orang bisa
			// bergantian masuk di perangkat yang sama
			queryParams: { prompt: 'select_account' }
		}
	});
}

export function masukEmail(email: string, sandi: string) {
	return supabase.auth.signInWithPassword({ email: email.trim(), password: sandi });
}

export function daftarEmail(nama: string, email: string, sandi: string) {
	return supabase.auth.signUp({
		email: email.trim(),
		password: sandi,
		options: { data: { full_name: nama.trim() }, emailRedirectTo: location.origin }
	});
}

export function keluar() {
	return supabase.auth.signOut();
}

// Pesan galat bawaan Supabase diubah menjadi bahasa Indonesia yang mudah dipahami
export function terjemahkanGalat(pesan: string) {
	const m = pesan.toLowerCase();
	if (m.includes('invalid login credentials')) return 'Email atau kata sandi salah.';
	if (m.includes('email not confirmed'))
		return 'Email belum dikonfirmasi. Periksa kotak masuk email Anda.';
	if (m.includes('already registered')) return 'Email ini sudah terdaftar. Silakan masuk.';
	if (m.includes('password should be')) return 'Kata sandi terlalu lemah atau terlalu pendek.';
	if (m.includes('rate limit') || m.includes('too many'))
		return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
	return 'Terjadi kesalahan: ' + pesan;
}
