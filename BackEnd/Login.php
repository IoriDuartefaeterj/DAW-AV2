<?php
header("Content-Type: application/json");
session_start();
require 'Configurações.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->email) && isset($data->senha)) {
    $email =$data->email;
    $password =$data->senha;

    $stmt =$pdo->prepare("SELECT * FROM usuários WHERE email = ?");
    $stmt->execute([$email]);
    $user =$stmt->fetch();

    if($user && password_verify($password,$user['senha'])) {
        $_SESSION['usuário_id'] =$user['id'];
        echo json_encode(["status" => "success", "message" => "Login aprovado."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Email ou senha incorretos."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Dados incompletos."]);
}
?>
