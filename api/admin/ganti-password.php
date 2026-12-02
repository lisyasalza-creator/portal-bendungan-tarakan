<?php
declare(strict_types=1);

require dirname(__DIR__) . '/helpers.php';

metode('POST');
$admin = adminAktif();
periksaCsrf();
$data = ambilJson();
$nama = teksBersih($data['nama'] ?? null, 120);
$email = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
$passwordLama = $data['password_lama'] ?? '';
$passwordBaru = $data['password_baru'] ?? '';

if ($nama === '') {
    kirimJson(['pesan' => 'Nama wajib diisi.', 'field' => 'nama'], 422);
}
if (!$email) {
    kirimJson(['pesan' => 'Email tidak valid.', 'field' => 'email'], 422);
}
if (!is_string($passwordLama)) {
    kirimJson([
        'pesan' => 'Password lama harus berupa teks.',
        'field' => 'password_lama'
    ], 422);
}
if (!is_string($passwordBaru)) {
    kirimJson([
        'pesan' => 'Password baru harus berupa teks.',
        'field' => 'password_baru'
    ], 422);
}
if ($passwordBaru !== '' && strlen($passwordBaru) < 10) {
    kirimJson([
        'pesan' => 'Password baru minimal 10 karakter.',
        'field' => 'password_baru'
    ], 422);
}

try {
    $pdo = db();
    $ambil = $pdo->prepare(
        'SELECT password_hash FROM users WHERE id = :id AND role = :role'
    );
    $ambil->execute(['id' => $admin['id'], 'role' => 'admin']);
    $pengguna = $ambil->fetch();
    if (!$pengguna || !password_verify($passwordLama, $pengguna['password_hash'])) {
        kirimJson([
            'pesan' => 'Password lama tidak cocok.',
            'field' => 'password_lama'
        ], 403);
    }

    if ($passwordBaru === '') {
        $ubah = $pdo->prepare(
            'UPDATE users SET nama = :nama, email = :email WHERE id = :id'
        );
        $ubah->execute([
            'nama' => $nama,
            'email' => $email,
            'id' => $admin['id'],
        ]);
    } else {
        $ubah = $pdo->prepare(
            'UPDATE users
             SET nama = :nama, email = :email, password_hash = :hash
             WHERE id = :id'
        );
        $ubah->execute([
            'nama' => $nama,
            'email' => $email,
            'hash' => password_hash($passwordBaru, PASSWORD_DEFAULT),
            'id' => $admin['id'],
        ]);
    }
    $_SESSION['admin']['nama'] = $nama;
    $_SESSION['admin']['email'] = $email;
    kirimJson(['pesan' => 'Profil admin berhasil diperbarui.']);
} catch (PDOException $galat) {
    if ($galat->getCode() === '23000') {
        kirimJson([
            'pesan' => 'Email tersebut sudah digunakan akun lain.',
            'field' => 'email'
        ], 422);
    }
    responsGagal($galat);
} catch (Throwable $galat) {
    responsGagal($galat);
}
