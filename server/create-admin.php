<?php

declare(strict_types=1);

use App\Database\Connection;

require_once __DIR__ . '/src/database/Connection.php';

if (PHP_SAPI !== 'cli' || $argc !== 2) {
    fwrite(STDERR, "Использование: php create-admin.php ЛОГИН\n");
    exit(1);
}

try {
    $pdo = Connection::create();
    $pdo->beginTransaction();
    $pdo->exec('LOCK TABLE users IN EXCLUSIVE MODE');
    if ($pdo->query("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1")->fetchColumn()) {
        throw new RuntimeException('Администратор уже существует.');
    }
    $statement = $pdo->prepare("UPDATE users SET role = 'admin', status = 'active' WHERE lower(login) = lower(:login) RETURNING login");
    $statement->execute(['login' => $argv[1]]);
    $login = $statement->fetchColumn();
    if ($login === false) {
        throw new RuntimeException('Пользователь с таким логином не найден. Сначала зарегистрируйтесь.');
    }
    $pdo->commit();
    echo "Администратор назначен: {$login}\n";
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, $exception->getMessage() . "\n");
    exit(1);
}
