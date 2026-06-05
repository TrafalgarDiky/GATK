class PemintaModel {
  final String id;
  final String nama;
  final String divisi;

  const PemintaModel({
    required this.id,
    required this.nama,
    required this.divisi,
  });

  factory PemintaModel.fromJson(Map<String, dynamic> json) => PemintaModel(
        id: json['id'] as String,
        nama: json['nama'] as String,
        divisi: json['divisi'] as String? ?? '',
      );
}

class BarangSummary {
  final String id;
  final String kodeBarang;
  final String namaBarang;
  final String satuan;

  const BarangSummary({
    required this.id,
    required this.kodeBarang,
    required this.namaBarang,
    required this.satuan,
  });

  factory BarangSummary.fromJson(Map<String, dynamic> json) => BarangSummary(
        id: json['id'] as String,
        kodeBarang: json['kodeBarang'] as String,
        namaBarang: json['namaBarang'] as String,
        satuan: json['satuan'] as String? ?? '',
      );
}

class PermintaanItemModel {
  final String id;
  final String barangId;
  final int jumlahDiminta;
  final int? jumlahDisetujui;
  final BarangSummary barang;

  const PermintaanItemModel({
    required this.id,
    required this.barangId,
    required this.jumlahDiminta,
    this.jumlahDisetujui,
    required this.barang,
  });

  factory PermintaanItemModel.fromJson(Map<String, dynamic> json) =>
      PermintaanItemModel(
        id: json['id'] as String,
        barangId: json['barangId'] as String,
        jumlahDiminta: json['jumlahDiminta'] as int,
        jumlahDisetujui: json['jumlahDisetujui'] as int?,
        barang: BarangSummary.fromJson(
            json['barang'] as Map<String, dynamic>),
      );
}

class PermintaanSummary {
  final String id;
  final String kodePermintaan;
  final String statusAdmin;
  final PemintaModel peminta;
  final int? jumlahItem;
  final List<PermintaanItemModel>? items;

  const PermintaanSummary({
    required this.id,
    required this.kodePermintaan,
    required this.statusAdmin,
    required this.peminta,
    this.jumlahItem,
    this.items,
  });

  factory PermintaanSummary.fromJson(Map<String, dynamic> json) {
    final rawItems = json['items'] as List<dynamic>?;
    return PermintaanSummary(
      id: json['id'] as String,
      kodePermintaan: json['kodePermintaan'] as String,
      statusAdmin: json['statusAdmin'] as String,
      peminta: PemintaModel.fromJson(
          json['peminta'] as Map<String, dynamic>),
      jumlahItem: json['jumlahItem'] as int?,
      items: rawItems
          ?.map((e) =>
              PermintaanItemModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class TugasModel {
  final String id;
  final String permintaanId;
  final String? petugasId;
  final String? lokasiTujuan;
  final String statusTugas;
  final bool dibuatOtomatis;
  final String createdAt;
  final String updatedAt;
  final PermintaanSummary? permintaan;

  const TugasModel({
    required this.id,
    required this.permintaanId,
    this.petugasId,
    this.lokasiTujuan,
    required this.statusTugas,
    required this.dibuatOtomatis,
    required this.createdAt,
    required this.updatedAt,
    this.permintaan,
  });

  factory TugasModel.fromJson(Map<String, dynamic> json) => TugasModel(
        id: json['id'] as String,
        permintaanId: json['permintaanId'] as String,
        petugasId: json['petugasId'] as String?,
        lokasiTujuan: json['lokasiTujuan'] as String?,
        statusTugas: json['statusTugas'] as String,
        dibuatOtomatis: json['dibuatOtomatis'] as bool? ?? false,
        createdAt: json['createdAt'] as String,
        updatedAt: json['updatedAt'] as String,
        permintaan: json['permintaan'] != null
            ? PermintaanSummary.fromJson(
                json['permintaan'] as Map<String, dynamic>)
            : null,
      );
}

class PaginatedTugas {
  final List<TugasModel> items;
  final int page;
  final int limit;
  final int total;
  final int totalPages;

  const PaginatedTugas({
    required this.items,
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
  });

  factory PaginatedTugas.fromJson(Map<String, dynamic> json) {
    final meta = json['meta'] as Map<String, dynamic>;
    final rawItems = json['items'] as List<dynamic>;
    return PaginatedTugas(
      items: rawItems
          .map((e) => TugasModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      page: meta['page'] as int,
      limit: meta['limit'] as int,
      total: meta['total'] as int,
      totalPages: meta['totalPages'] as int,
    );
  }
}
