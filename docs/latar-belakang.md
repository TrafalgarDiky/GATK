1.1. Latar Belakang
Perkembangan teknologi informasi saat ini telah membawa perubahan besar dalam berbagai aspek kehidupan, termasuk dalam pengelolaan data dan sistem administrasi pada suatu instansi. Penggunaan sistem informasi yang terkomputerisasi dapat meningkatkan efisiensi, akurasi, serta kecepatan dalam pengolahan data dibandingkan dengan sistem manual.
Pada instansi tempat kerja praktik, proses permintaan alat tulis kantor (ATK) masih menggunakan Google Form sebagai media input permintaan barang dan Google Spreadsheet sebagai media pencatatan data. Meskipun metode ini cukup membantu dalam pengumpulan data, namun masih terdapat beberapa kendala, seperti keterlambatan penyampaian informasi permintaan kepada admin, tidak adanya sistem monitoring status permintaan barang secara real-time, serta pengelolaan data yang belum terintegrasi dengan baik.
Selain itu, staff masih harus melakukan konfirmasi secara manual kepada admin setelah melakukan pengisian formulir, sehingga menyebabkan proses menjadi kurang efisien dan berpotensi menimbulkan kesalahan komunikasi. Dalam proses distribusi barang, belum terdapat sistem yang dapat memantau tugas petugas secara terstruktur, sehingga menyulitkan dalam pengawasan dan pengelolaan distribusi barang.
Berdasarkan penelitian-penelitian sebelumnya, sebagian besar sistem inventory hanya berfokus pada pencatatan stok barang berbasis web tanpa adanya integrasi dengan aplikasi mobile. Selain itu, beberapa sistem belum menerapkan mekanisme keamanan yang memadai dalam pengelolaan data, khususnya dalam penggunaan layanan API. Hal ini menunjukkan adanya kesenjangan (gap) dalam pengembangan sistem yang terintegrasi antara web dan mobile dengan keamanan yang baik.
Oleh karena itu, diperlukan suatu sistem informasi yang mampu mengelola proses permintaan, persetujuan, dan distribusi barang secara terintegrasi, real-time, dan efisien. Solusi yang ditawarkan adalah membangun Sistem Informasi Gudang ATK (GATK) berbasis web yang terintegrasi dengan aplikasi mobile melalui Web Service API berbasis REST serta menerapkan JSON Web Token (JWT) sebagai sistem autentikasi untuk meningkatkan keamanan.

1.2. Perumusan Masalah
Berdasarkan latar belakang yang telah diuraikan, maka rumusan masalah dalam penelitian ini adalah:
1.	Bagaimana membangun sistem informasi yang dapat mengatasi kelemahan penggunaan Google Form dan Google Spreadsheet dalam pengelolaan ATK? 
2.	Bagaimana merancang sistem yang mampu menampilkan status permintaan barang secara real-time? 
3.	Bagaimana mengintegrasikan aplikasi web dan mobile dalam satu sistem menggunakan Web Service API berbasis REST? 
4.	Bagaimana menerapkan sistem keamanan pada layanan API menggunakan JSON Web Token (JWT)? 

1.3. Batasan Masalah
Agar penelitian lebih terarah dan tidak meluas, maka diberikan batasan masalah sebagai berikut:
1.	Sistem hanya digunakan untuk pengelolaan alat tulis kantor (ATK). 
2.	Sistem berbasis web digunakan oleh Admin dan Staff, sedangkan aplikasi mobile digunakan oleh Petugas. 
3.	Sistem menggunakan Web Service API berbasis REST dengan format pertukaran data JSON. 
4.	Sistem menerapkan autentikasi menggunakan JSON Web Token (JWT). 
5.	Penelitian ini termasuk dalam kategori pengembangan sistem informasi berbasis web dan mobile. 


1.4. Tujuan dan Manfaat

1.4.1. Tujuan
Tujuan dari penelitian ini adalah:
1.	Membangun sistem informasi gudang ATK berbasis web dan mobile. 
2.	Menerapkan metode REST API sebagai media integrasi antara sistem web dan mobile. 
3.	Meningkatkan efisiensi dan akurasi dalam pengelolaan data permintaan dan distribusi ATK. 
4.	Menerapkan sistem keamanan menggunakan JSON Web Token (JWT).

1.4.2. Manfaat
Manfaat dari penelitian ini adalah:
1.	Bagi Instansi
Membantu meningkatkan efisiensi dan efektivitas dalam pengelolaan gudang ATK secara terintegrasi. 
2.	Bagi Pengguna
Mempermudah dalam melakukan permintaan barang, persetujuan, serta monitoring status secara real-time. 
3.	Bagi Penulis
Menambah wawasan dan pengalaman dalam pengembangan sistem berbasis web, API, dan mobile. 

1.5. Metode Pengembangan / Metodologi
Metode pengembangan sistem yang digunakan dalam penelitian ini adalah metode Waterfall, yang terdiri dari beberapa tahapan sebagai berikut:
1.	Pengumpulan Data
Pengumpulan data dilakukan melalui observasi langsung pada instansi serta studi literatur dari berbagai sumber yang relevan. 
2.	Analisis Sistem
Tahap ini dilakukan untuk menganalisis kebutuhan sistem berdasarkan permasalahan yang ada pada proses pengelolaan ATK. Analisis dilakukan dengan mengidentifikasi kebutuhan pengguna, menganalisis alur proses permintaan barang yang sedang berjalan, serta menentukan kebutuhan fungsional dan non-fungsional sistem.
3.	Perancangan Sistem
Perancangan sistem dilakukan dengan membuat desain sistem menggunakan diagram seperti Use Case Diagram dan Entity Relationship Diagram (ERD). 
4.	Implementasi Sistem
Sistem dikembangkan menggunakan teknologi React.js sebagai frontend, Node.js dengan framework Express sebagai backend, serta PostgreSQL sebagai database. 
5.	Pengujian Sistem
Pengujian dilakukan untuk memastikan sistem berjalan dengan baik dan sesuai dengan kebutuhan pengguna. 
