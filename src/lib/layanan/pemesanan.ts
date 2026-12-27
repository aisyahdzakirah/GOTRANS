import { supabase } from '../supabase';

export type Pilihan = { id: number; nama: string };
export type TarifBaris = { tujuan_id: number; jenis_id: number; harga: number };
export type Ulasan = { rating: number; masukan: string | null };

export type Pesanan = {
	id: number;
	status: string;
	tgl_berangkat: string;
	tgl_kembali: string;
	keperluan: string;
	tujuan_lain: string | null;
	estimasi_tarif: number | null;
	alasan_penolakan: string | null;
	jenis_kendaraan: { nama: string } | null;
	tujuan: { nama: string } | null;
	kendaraan: { nama: string; plat: string | null } | null;
	driver: { nama: string } | null;
	ulasan: Ulasan | Ulasan[] | null;
};

export type DataPemesanan = {
	jenisId: number;
	tujuanId: number | null;
	tujuanLain: string | null;
	jumlah: number;
	berangkat: Date;
	kembali: Date;
	keperluan: string;
	estimasi: number | null;
};

// ---------- Form pengajuan ----------

export async function muatPilihanForm() {
	const [j, t, tf] = await Promise.all([
		supabase.from('jenis_kendaraan').select('id, nama').order('id'),
		supabase.from('tujuan').select('id, nama').order('nama'),
		supabase.from('tarif').select('tujuan_id, jenis_id, harga')
	]);
	const error = j.error ?? t.error ?? tf.error;
	if (error) throw new Error(error.message);
	return {
		jenis: (j.data ?? []) as Pilihan[],
		tujuan: (t.data ?? []) as Pilihan[],
		tarif: (tf.data ?? []) as TarifBaris[]
	};
}

// Mahasiswa wajib punya nama, NIM, dan nomor HP; peran lain cukup nama dan nomor HP
export async function profilSiapMemesan(userId: string, role: string | null) {
	const { data, error } = await supabase
		.from('profiles')
		.select('nama, nim, no_hp')
		.eq('id', userId)
		.single();
	if (error) throw new Error(error.message);
	return !!(data.nama && data.no_hp && (role !== 'mahasiswa' || data.nim));
}

export async function ajukanPemesanan(userId: string, d: DataPemesanan, file: File) {
	// 1. Unggah izin DKP ke Storage (satu folder per pengguna)
	const path = `${userId}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
	const unggah = await supabase.storage.from('dokumen').upload(path, file);
	if (unggah.error) throw new Error('Izin DKP gagal diunggah: ' + unggah.error.message);

	// 2. Simpan pemesanan; bila gagal, file yang sudah terunggah dibersihkan
	const { data, error } = await supabase
		.from('pemesanan')
		.insert({
			mahasiswa_id: userId,
			jenis_id: d.jenisId,
			tujuan_id: d.tujuanId,
			tujuan_lain: d.tujuanLain,
			keperluan: d.keperluan,
			jumlah_penumpang: d.jumlah,
			tgl_berangkat: d.berangkat.toISOString(),
			tgl_kembali: d.kembali.toISOString(),
			estimasi_tarif: d.estimasi
		})
		.select('id')
		.single();
	if (error || !data) {
		await supabase.storage.from('dokumen').remove([path]);
		throw new Error('Pemesanan gagal disimpan: ' + (error?.message ?? 'tidak diketahui'));
	}

	// 3. Catat dokumennya; bila gagal, pengajuan dibatalkan agar tidak tersisa tanpa izin
	const dok = await supabase
		.from('dokumen')
		.insert({ pemesanan_id: data.id, jenis: 'izin_dkp', file_path: path });
	if (dok.error) {
		await supabase.from('pemesanan').update({ status: 'dibatalkan' }).eq('id', data.id);
		throw new Error('Dokumen gagal dicatat, pengajuan dibatalkan: ' + dok.error.message);
	}
}

// ---------- Riwayat ----------

export async function muatRiwayat(userId: string): Promise<Pesanan[]> {
	const { data, error } = await supabase
		.from('pemesanan')
		.select(
			'id, status, tgl_berangkat, tgl_kembali, keperluan, tujuan_lain, estimasi_tarif, alasan_penolakan, ' +
				'jenis_kendaraan(nama), tujuan(nama), kendaraan(nama, plat), driver(nama), ulasan(rating, masukan)'
		)
		.eq('mahasiswa_id', userId)
		.order('created_at', { ascending: false });
	if (error) throw new Error(error.message);
	return (data ?? []) as unknown as Pesanan[];
}

// RLS tidak memberi galat bila tidak ada baris yang boleh diubah, jadi hasilnya diperiksa sendiri
export async function batalkanPesanan(id: number) {
	const { data, error } = await supabase
		.from('pemesanan')
		.update({ status: 'dibatalkan' })
		.eq('id', id)
		.eq('status', 'diajukan')
		.select('id');
	if (error) throw new Error(error.message);
	if (!data || data.length === 0)
		throw new Error('Pengajuan sudah diproses staf, jadi tidak bisa dibatalkan lagi.');
}

export async function kirimUlasan(
	pemesananId: number,
	userId: string,
	rating: number,
	masukan: string
) {
	const { error } = await supabase.from('ulasan').insert({
		pemesanan_id: pemesananId,
		mahasiswa_id: userId,
		rating,
		masukan: masukan.trim() || null
	});
	if (error) throw new Error(error.message);
}

// Hasil relasi bisa berupa satu objek atau daftar, jadi diseragamkan
export const ulasanDari = (p: Pesanan) =>
	Array.isArray(p.ulasan) ? (p.ulasan[0] ?? null) : p.ulasan;
