<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli'
    && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['pesan' => 'Endpoint tidak ditemukan.']);
    exit;
}

function kirimNotifStatus(
    string $tujuan,
    string $kodeTiket,
    string $statusBaru
): bool {
    global $pengaturan;

    $mail = null;
    try {
        require_once dirname(__DIR__) . '/vendor/autoload.php';

        $konfigurasi = $pengaturan['mail'];
        if (
            $konfigurasi['host'] === ''
            || $konfigurasi['user'] === ''
            || $konfigurasi['password'] === ''
            || $konfigurasi['port'] < 1
            || $konfigurasi['port'] > 65535
        ) {
            throw new RuntimeException('Konfigurasi SMTP belum lengkap.');
        }
        if (filter_var($tujuan, FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException('Alamat email tujuan tidak valid.');
        }

        $mail = new PHPMailer\PHPMailer\PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = $konfigurasi['host'];
        $mail->SMTPAuth = true;
        $mail->Username = $konfigurasi['user'];
        $mail->Password = $konfigurasi['password'];
        $mail->Port = $konfigurasi['port'];
        $mail->SMTPSecure = $mail->Port === 465
            ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS
            : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->SMTPAutoTLS = true;
        $mail->Timeout = 10;
        $mail->CharSet = 'UTF-8';
        $mail->setFrom($konfigurasi['user'], $konfigurasi['from_name']);

        $caFile = trim($konfigurasi['ca_file']);
        if ($caFile !== '') {
            if (!is_file($caFile) || !is_readable($caFile)) {
                throw new RuntimeException(
                    'MAIL_CA_FILE tidak menunjuk ke file sertifikat CA yang dapat dibaca.'
                );
            }
            $mail->SMTPOptions = [
                'ssl' => [
                    'verify_peer' => true,
                    'verify_peer_name' => true,
                    'allow_self_signed' => false,
                    'cafile' => $caFile,
                ],
            ];
        }

        $mail->addAddress($tujuan);
        $mail->isHTML(true);
        $mail->Subject = 'Pemberitahuan status laporan ' . $kodeTiket;

        $kodeHtml = htmlspecialchars(
            $kodeTiket,
            ENT_QUOTES | ENT_SUBSTITUTE,
            'UTF-8'
        );
        $statusHtml = htmlspecialchars(
            $statusBaru,
            ENT_QUOTES | ENT_SUBSTITUTE,
            'UTF-8'
        );
        $portalHtml = htmlspecialchars(
            'Portal Bendungan Tarakan',
            ENT_QUOTES | ENT_SUBSTITUTE,
            'UTF-8'
        );
        $mail->Body = '<p>Halo,</p>'
            . '<p>Status laporan Anda telah diperbarui.</p>'
            . '<p>Kode tiket: <strong>' . $kodeHtml . '</strong><br>'
            . 'Status baru: <strong>' . $statusHtml . '</strong></p>'
            . '<p>Terima kasih telah menggunakan ' . $portalHtml . '.</p>';
        $mail->AltBody = "Halo,\n\n"
            . "Status laporan Anda telah diperbarui.\n"
            . "Kode tiket: $kodeTiket\n"
            . "Status baru: $statusBaru\n\n"
            . "Terima kasih telah menggunakan Portal Bendungan Tarakan.";
        $mail->send();
        return true;
    } catch (Throwable $galat) {
        $errorInfo = $mail instanceof PHPMailer\PHPMailer\PHPMailer
            ? trim($mail->ErrorInfo)
            : '';
        error_log(
            'Gagal mengirim notifikasi email status. PHPMailer ErrorInfo: '
            . ($errorInfo !== '' ? $errorInfo : 'tidak tersedia')
            . '; Exception: ' . $galat->getMessage()
        );
        return false;
    }
}
