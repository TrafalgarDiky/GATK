class UserModel {
  final String id;
  final String nama;
  final String email;
  final String role;
  final String? divisi;
  final String statusAkun;
  final bool mustChangePassword;

  const UserModel({
    required this.id,
    required this.nama,
    required this.email,
    required this.role,
    this.divisi,
    required this.statusAkun,
    required this.mustChangePassword,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['id'] as String,
        nama: json['nama'] as String,
        email: json['email'] as String,
        role: json['role'] as String,
        divisi: json['divisi'] as String?,
        statusAkun: json['statusAkun'] as String,
        mustChangePassword: json['mustChangePassword'] as bool? ?? false,
      );

  UserModel copyWith({bool? mustChangePassword}) => UserModel(
        id: id,
        nama: nama,
        email: email,
        role: role,
        divisi: divisi,
        statusAkun: statusAkun,
        mustChangePassword: mustChangePassword ?? this.mustChangePassword,
      );
}
