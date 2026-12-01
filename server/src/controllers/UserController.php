<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Http\ApiException;
use PDOException;

final class UserController extends BaseController
{
    public function index(): array
    {
        return $this->pdo->query('SELECT id, name, login, email, role, status, created_at AS "createdAt" FROM users ORDER BY created_at DESC, id DESC')->fetchAll();
    }

    public function update(int $id): array
    {
        $body = $this->body();
        $name = $this->string($body, 'name', 120);
        $login = $this->string($body, 'login', 50);
        $email = $this->string($body, 'email', 255);
        $role = $body['role'] ?? null;
        $status = $body['status'] ?? null;
        if (mb_strlen($login) < 3 || !preg_match('/^[a-zA-Z0-9_.-]+$/D', $login)) {
            throw new ApiException('Логин должен содержать от 3 до 50 латинских букв, цифр или символов _.-', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new ApiException('Укажите корректный email.', 422);
        }
        if (!in_array($role, ['guest', 'operator'], true) || !in_array($status, ['pending', 'active'], true)
            || ($role === 'guest' && $status !== 'pending') || ($role === 'operator' && $status !== 'active')) {
            throw new ApiException('Укажите корректный статус заявки.', 422);
        }
        try {
            $statement = $this->pdo->prepare('UPDATE users SET name = :name, login = :login, email = :email, role = :role, status = :status WHERE id = :id AND role <> :admin RETURNING id, name, login, email, role, status, created_at AS "createdAt"');
            $statement->execute(['name' => $name, 'login' => $login, 'email' => $email, 'role' => $role, 'status' => $status, 'id' => $id, 'admin' => 'admin']);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23505') {
                throw new ApiException('Пользователь с таким логином или email уже существует.', 409);
            }
            throw $exception;
        }
        return $statement->fetch() ?: throw new ApiException('Пользователь не найден или недоступен для изменения.', 404);
    }
}
