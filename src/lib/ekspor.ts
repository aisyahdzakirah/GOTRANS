import { labelStatus, waktu } from './format';
import type { Pengajuan } from './layanan/verifikasi';

// Membuat berkas Excel (.xlsx) dari daftar pesanan lalu mengunduhnya.
// Pustaka exceljs dimuat hanya saat tombol diklik agar halaman tetap ringan.
export async function unduhExcel(daftar: Pengajuan[]) {
	const ExcelJS = (await import('exceljs')).default;
	const buku = new ExcelJS.Workbook();
	buku.creator = 'GOTRANS UNIDA Gontor';
	const lembar = buku.addWorksheet('Riwayat pesanan', { views: [{ state: 'frozen', ySplit: 1 }] });

	lembar.columns = [
		{ header: 'No', key: 'no', width: 5 },
		{ header: 'Diajukan', key: 'dibuat', width: 20 },
		{ header: 'Pemohon', key: 'nama', width: 24 },
		{ header: 'NIM', key: 'nim', width: 16 },
		{ header: 'No. HP', key: 'hp', width: 16 },
		{ header: 'Jenis kendaraan', key: 'jenis', width: 22 },
		{ header: 'Tujuan', key: 'tujuan', width: 22 },
		{ header: 'Berangkat', key: 'berangkat', width: 20 },
		{ header: 'Kembali', key: 'kembali', width: 20 },
		{ header: 'Penumpang', key: 'penumpang', width: 11 },
		{ header: 'Keperluan', key: 'keperluan', width: 34 },
		{ header: 'Estimasi tarif (Rp)', key: 'tarif', width: 18 },
		{ header: 'Status', key: 'status', width: 20 },
		{ header: 'Kendaraan', key: 'kendaraan', width: 24 },
		{ header: 'Driver', key: 'driver', width: 14 },
		{ header: 'Alasan penolakan', key: 'alasan', width: 40 }
	];

	daftar.forEach((p, i) =>
		lembar.addRow({
			no: i + 1,
			dibuat: waktu(p.created_at),
			nama: p.profiles?.nama ?? '',
			nim: p.profiles?.nim ?? '',
			hp: p.profiles?.no_hp ?? '',
			jenis: p.jenis_kendaraan?.nama ?? '',
			tujuan: p.tujuan?.nama ?? p.tujuan_lain ?? '',
			berangkat: waktu(p.tgl_berangkat),
			kembali: waktu(p.tgl_kembali),
			penumpang: p.jumlah_penumpang,
			keperluan: p.keperluan,
			tarif: p.estimasi_tarif ?? null,
			status: labelStatus[p.status] ?? p.status,
			kendaraan: p.kendaraan ? `${p.kendaraan.nama} (${p.kendaraan.plat ?? '-'})` : '',
			driver: p.driver?.nama ?? '',
			alasan: p.alasan_penolakan ?? ''
		})
	);

	// Tampilan: judul kolom biru tua, filter aktif, format rupiah
	const judul = lembar.getRow(1);
	judul.font = { bold: true, color: { argb: 'FFFFFFFF' } };
	judul.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B3D91' } };
	judul.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
	judul.height = 24;
	lembar.getColumn('tarif').numFmt = '#,##0';
	lembar.getColumn('keperluan').alignment = { wrapText: true, vertical: 'top' };
	lembar.autoFilter = {
		from: { row: 1, column: 1 },
		to: { row: 1, column: lembar.columns.length }
	};

	const isi = await buku.xlsx.writeBuffer();
	const berkas = new Blob([isi], {
		type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
	});
	const tanggal = new Date().toISOString().slice(0, 10);
	const tautan = document.createElement('a');
	tautan.href = URL.createObjectURL(berkas);
	tautan.download = `riwayat-gotrans-${tanggal}.xlsx`;
	tautan.click();
	URL.revokeObjectURL(tautan.href);
}
