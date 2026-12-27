import { supabase } from '../supabase';
import { nomorWa, waktu } from '../format';

export type Dokumen = { id: number; jenis: string; file_path: string; status: string };

export type Pengajuan = {
	id: number;
	created_at: string;
	status: string;
	tgl_berangkat: string;
	tgl_kembali: string;
	keperluan: string;
	jumlah_penumpang: number;
	tujuan_lain: string | null;
	estimasi_tarif: number | null;
	alasan_penolakan: string | null;
	jenis_id: number;
	profiles: { nama: string | null; nim: string | null; no_hp: string | null } | null;
	jenis_kendaraan: { nama: string } | null;
	tujuan: { nama: string } | null;
	kendaraan: { nama: string; plat: string | null } | null;
	driver: { nama: string; no_hp: string | null } | null;
	dokumen: Dokumen[];
};

export type PilihanKendaraan = {
	id: number;
	nama: string;
	plat: string | null;
	status: string;
	jenis_id: number;
};
export type PilihanDriver = { id: number; nama: string; no_hp: string | null };

const KOLOM =
	'id, created_at, status, tgl_berangkat, tgl_kembali, keperluan, jumlah_penumpang, tujuan_lain, estimasi_tarif, ' +
	'alasan_penolakan, jenis_id, profiles(nama, nim, no_hp), jenis_kendaraan(nama), tujuan(nama), ' +
	'kendaraan(nama, plat), driver(nama, no_hp), dokumen(id, jenis, file_path, status)';

export async function muatPengajuan(): Promise<Pengajuan[]> {
	const { data, error } = await supabase
		.from('pemesanan')
		.select(KOLOM)
		.order('tgl_berangkat', { ascending: true });
	if (error) throw new Error(error.message);
	return (data ?? []) as unknown as Pengajuan[];
}

export async function muatPilihan() {
	const [k, d] = await Promise.all([
		supabase.from('kendaraan').select('id, nama, plat, status, jenis_id').order('nama'),
		supabase.from('driver').select('id, nama, no_hp').eq('aktif', true).order('nama')
	]);
	if (k.error) throw new Error(k.error.message);
	if (d.error) throw new Error(d.error.message);
	return {
		kendaraan: (k.data ?? []) as PilihanKendaraan[],
		driver: (d.data ?? []) as PilihanDriver[]
	};
}

export async function profilStaf(userId: string) {
	const { data, error } = await supabase
		.from('profiles')
		.select('nama, jabatan')
		.eq('id', userId)
		.single();
	if (error) throw new Error(error.message);
	return { nama: data.nama as string | null, jabatan: data.jabatan as string | null };
}

// Memeriksa jadwal lebih dulu agar pesan galatnya jelas. Database juga menolak
// jadwal bentrok lewat constraint, jadi ini lapisan kedua.
export async function cekBentrok(p: Pengajuan, kendaraanId: number, driverId: number) {
	const { data, error } = await supabase
		.from('pemesanan')
		.select('kendaraan_id, driver_id')
		.in('status', ['dijadwalkan', 'berjalan'])
		.neq('id', p.id)
		.lt('tgl_berangkat', p.tgl_kembali)
		.gt('tgl_kembali', p.tgl_berangkat)
		.or(`kendaraan_id.eq.${kendaraanId},driver_id.eq.${driverId}`);
	if (error) throw new Error(error.message);
	const rows = data ?? [];
	if (rows.some((r) => r.kendaraan_id === kendaraanId))
		return 'Kendaraan itu sudah terjadwal pada waktu yang sama.';
	if (rows.some((r) => r.driver_id === driverId))
		return 'Driver itu sudah terjadwal pada waktu yang sama.';
	return null;
}

// RLS tidak memberi galat bila tidak ada baris yang boleh diubah, jadi jumlah
// baris yang berubah diperiksa sendiri.
async function ubahPengajuan(id: number, nilai: Record<string, unknown>) {
	const { data, error } = await supabase
		.from('pemesanan')
		.update(nilai)
		.eq('id', id)
		.eq('status', 'diajukan')
		.select('id');
	if (error) {
		if (error.code === '23P01') throw new Error('Jadwal bentrok dengan pesanan lain.');
		throw new Error(error.message);
	}
	if (!data || data.length === 0)
		throw new Error('Pengajuan tidak berubah. Mungkin sudah diproses atau Anda tidak berhak.');
}

export const setujui = (id: number, kendaraanId: number, driverId: number) =>
	ubahPengajuan(id, { status: 'dijadwalkan', kendaraan_id: kendaraanId, driver_id: driverId });

export const tolak = (id: number, alasan: string) =>
	ubahPengajuan(id, { status: 'ditolak', alasan_penolakan: alasan });

export async function urlDokumen(path: string) {
	const { data, error } = await supabase.storage.from('dokumen').createSignedUrl(path, 300);
	if (error) throw new Error(error.message);
	return data.signedUrl;
}

// Tautan WhatsApp berisi pesan tugas siap kirim ke driver
export function linkWaTugas(
	p: Pengajuan,
	driver: { nama: string; no_hp: string | null } | null,
	kendaraan: { nama: string; plat: string | null } | null
): string | null {
	if (!driver?.no_hp) return null;
	const tujuan = p.tujuan?.nama ?? p.tujuan_lain ?? '-';
	const armada = kendaraan ? `${kendaraan.nama} (${kendaraan.plat ?? 'tanpa plat'})` : '-';
	const teks =
		`Halo ${driver.nama}, ada tugas dari GOTRANS.\n` +
		`Tujuan: ${tujuan}\n` +
		`Berangkat: ${waktu(p.tgl_berangkat)}\n` +
		`Kembali: ${waktu(p.tgl_kembali)}\n` +
		`Kendaraan: ${armada}\n` +
		`Penumpang: ${p.jumlah_penumpang} orang\n` +
		`Pemohon: ${p.profiles?.nama ?? '-'} (${p.profiles?.no_hp ?? '-'})\n` +
		`Mohon konfirmasi. Terima kasih.`;
	return `https://wa.me/${nomorWa(driver.no_hp)}?text=${encodeURIComponent(teks)}`;
}

export const linkWaDriver = (p: Pengajuan) => linkWaTugas(p, p.driver, p.kendaraan);

// ---------- Pesanan serupa pada waktu yang sama ----------

export type PesananSerupa = {
	disetujui: Pengajuan[];
	menunggu: Pengajuan[];
	penuh: boolean;
};

const tumpangTindih = (a: Pengajuan, b: Pengajuan) =>
	new Date(a.tgl_berangkat) < new Date(b.tgl_kembali) &&
	new Date(a.tgl_kembali) > new Date(b.tgl_berangkat);

// Mencari pesanan lain dengan jenis kendaraan sama yang waktunya bertumpuk.
// "penuh" berarti semua unit jenis itu sudah terjadwal pada waktu tersebut.
export function cariPesananSerupa(
	p: Pengajuan,
	semua: Pengajuan[],
	kendaraan: PilihanKendaraan[]
): PesananSerupa {
	const serupa = semua.filter(
		(x) => x.id !== p.id && x.jenis_id === p.jenis_id && tumpangTindih(p, x)
	);
	const disetujui = serupa.filter((x) => ['dijadwalkan', 'berjalan'].includes(x.status));
	const menunggu = serupa.filter((x) => x.status === 'diajukan');
	const unit = kendaraan.filter(
		(k) => k.jenis_id === p.jenis_id && !['perawatan', 'nonaktif'].includes(k.status)
	).length;
	return { disetujui, menunggu, penuh: unit > 0 && disetujui.length >= unit };
}

// Alasan penolakan siap pakai yang akan dibaca pemohon di Riwayat dan beranda
export const alasanBentrok = (p: Pengajuan) =>
	`Pada ${waktu(p.tgl_berangkat)} sampai ${waktu(p.tgl_kembali)}, ` +
	`${p.jenis_kendaraan?.nama ?? 'kendaraan'} sudah dipesan pengguna lain. ` +
	'Silakan ajukan kembali di tanggal atau jam yang berbeda.';
