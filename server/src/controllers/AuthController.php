<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Http\ApiException;
use PDOException;

final class AuthController extends BaseController
{
    private const COOKIE = 'remember_token';
    private const LIFETIME = 60 * 60 * 24 * 30;

    public function register(): array
    {
        $body = $this->body();
        $name = $this->string($body, 'name', 120);
        $login = $this->string($body, 'login', 50);
        $email = $this->string($body, 'email', 255);
        $password = $body['password'] ?? null;
        if (mb_strlen($login) < 3 || !preg_match('/^[a-zA-Z0-9_.-]+$/D', $login)) {
            throw new ApiException('Логин должен содержать от 3 до 50 латинских букв, цифр или символов _.-', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new ApiException('Укажите корректный email.', 422);
        }
        if (!is_string($password) || strlen($password) < 8 || strlen($password) > 72) {
            throw new ApiException('Пароль должен содержать от 8 до 72 байт.', 422);
        }
        if ($password !== ($body['passwordConfirmation'] ?? null)) {
            throw new ApiException('Пароли не совпадают.', 422);
        }
        try {
            $statement = $this->pdo->prepare('INSERT INTO users (name, login, email, password_hash) VALUES (:name, :login, :email, :hash)');
            $statement->execute(['name' => $name, 'login' => $login, 'email' => $email, 'hash' => password_hash($password, PASSWORD_DEFAULT)]);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23505') {
                throw new ApiException('Пользователь с таким логином или email уже существует.', 409);
            }
            throw $exception;
        }
        return ['message' => 'Заявка отправлена. Дождитесь одобрения администратора.'];
    }

    public function login(): array
    {
        $body = $this->body();
        $identifier = $this->string($body, 'identifier', 255);
        $password = $body['password'] ?? null;
        if (!is_string($password)) {
            throw new ApiException('Введите пароль.', 422);
        }
        $statement = $this->pdo->prepare('SELECT * FROM users WHERE lower(login) = lower(:login) OR lower(email) = lower(:email)');
        $statement->execute(['login' => $identifier, 'email' => $identifier]);
        $user = $statement->fetch();
        if (!$user || !password_verify($password, $user['password_hash'])) {
            throw new ApiException('Неверный логин или пароль.', 401);
        }
        if ($user['status'] !== 'active') {
            throw new ApiException('Заявка ожидает одобрения администратора.', 403);
        }
        $this->forgetToken();
        session_regenerate_id(true);
        $this->recordLogin((int) $user['id']);
        $_SESSION['user_id'] = (int) $user['id'];
        if (($body['remember'] ?? false) === true) {
            $this->issueToken((int) $user['id']);
        }
        return ['user' => $this->currentUser()];
    }

    public function currentUser(): ?array
    {
        if (empty($_SESSION['user_id']) && isset($_COOKIE[self::COOKIE])) {
            $token = $_COOKIE[self::COOKIE];
            if (is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token)) {
                $statement = $this->pdo->prepare("SELECT u.id FROM remember_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = :hash AND t.expires_at > CURRENT_TIMESTAMP AND u.status = 'active'");
                $statement->execute(['hash' => hash('sha256', $token)]);
                $id = $statement->fetchColumn();
                if ($id !== false) {
                    $this->forgetToken();
                    session_regenerate_id(true);
                    $this->recordLogin((int) $id);
                    $_SESSION['user_id'] = (int) $id;
                    $this->issueToken((int) $id);
                }
            }
        }
        if (empty($_SESSION['user_id'])) {
            return null;
        }
        $statement = $this->pdo->prepare("SELECT id, name, login, email, role FROM users WHERE id = :id AND status = 'active'");
        $statement->execute(['id' => $_SESSION['user_id']]);
        $user = $statement->fetch();
        if (!$user) {
            return null;
        }
        $user['loginCount'] = $_SESSION['login_count'] ?? null;
        $user['previousLoginAt'] = $_SESSION['previous_login_at'] ?? null;
        return $user;
    }

    private function recordLogin(int $userId): void
    {
        $this->pdo->beginTransaction();
        try {
            $statement = $this->pdo->prepare('SELECT login_count, last_login_at FROM users WHERE id = :id FOR UPDATE');
            $statement->execute(['id' => $userId]);
            $previous = $statement->fetch();
            $update = $this->pdo->prepare('UPDATE users SET login_count = login_count + 1, last_login_at = CURRENT_TIMESTAMP WHERE id = :id');
            $update->execute(['id' => $userId]);
            $this->pdo->commit();
            $_SESSION['login_count'] = (int) $previous['login_count'] + 1;
            $_SESSION['previous_login_at'] = $previous['last_login_at'];
        } catch (\Throwable $exception) {
            $this->pdo->rollBack();
            throw $exception;
        }
    }

    public function logout(): void
    {
        $this->forgetToken();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $params['path'], 'secure' => $params['secure'], 'httponly' => true, 'samesite' => 'Lax']);
        }
        session_destroy();
    }

    private function issueToken(int $userId): void
    {
        $token = bin2hex(random_bytes(32));
        $statement = $this->pdo->prepare("INSERT INTO remember_tokens (token_hash, user_id, expires_at) VALUES (:hash, :id, CURRENT_TIMESTAMP + INTERVAL '30 days')");
        $statement->execute(['hash' => hash('sha256', $token), 'id' => $userId]);
        setcookie(self::COOKIE, $token, $this->cookieOptions(time() + self::LIFETIME));
    }

    private function forgetToken(): void
    {
        $token = $_COOKIE[self::COOKIE] ?? null;
        if (is_string($token)) {
            $statement = $this->pdo->prepare('DELETE FROM remember_tokens WHERE token_hash = :hash');
            $statement->execute(['hash' => hash('sha256', $token)]);
        }
        setcookie(self::COOKIE, '', $this->cookieOptions(time() - 3600));
        unset($_COOKIE[self::COOKIE]);
    }

    private function cookieOptions(int $expires): array
    {
        return ['expires' => $expires, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'httponly' => true, 'samesite' => 'Lax'];
    }
}
