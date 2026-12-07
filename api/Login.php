<?php
header("Content-Type: application/json");
session_start();
require 'Configurações.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->email) && isset($data->senha)) {
    $email =$data->email;
    $senha =$data->senha;

    $stmt =$pdo->prepare("SELECT * FROM usuários WHERE email = ?");
    $stmt->execute([$email]);
    $usuários =$stmt->fetch();

    if($usuários && password_verify($senha,$usuários['senha'])) {
        $_SESSION['usuário_id'] =$usuários['id'];
        echo json_encode(["status" => "success", "message" => "Login aprovado."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Email ou senha incorretos."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Dados incompletos."]);
}
?>
