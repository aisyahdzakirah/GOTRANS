// Fungsi tampilan yang dipakai bersama oleh banyak halaman

export const waktu = (s: string) =>
	new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');

// Teks status pemesanan yang dilihat pengguna
export const labelStatus: Record<string, string> = {
	diajukan: 'Menunggu persetujuan',
	dijadwalkan: 'Disetujui',
	berjalan: 'Sedang berjalan',
	selesai: 'Selesai',
	ditolak: 'Ditolak',
	dibatalkan: 'Dibatalkan'
};

// Ubah nomor lokal (08xx) menjadi format internasional untuk tautan WhatsApp
export const nomorWa = (noHp: string) => {
	const angka = noHp.replace(/\D/g, '');
	return angka.startsWith('0') ? '62' + angka.slice(1) : angka;
};

// Warna latar avatar yang konsisten untuk satu nama yang sama
export const warnaAvatar = (nama: string) => {
	let h = 0;
	for (const c of nama) h = (h * 31 + c.charCodeAt(0)) % 360;
	return `hsl(${h} 55% 40%)`;
};
