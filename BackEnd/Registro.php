<?php
header("Content-Type: application/json");
require 'Configurações.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->email) && isset($data->senha)) {
    $email = $data->email;
    $senha = password_hash($data->senha, PASSWORD_DEFAULT); // Criptografia da senha
    $nascimento = $data->nascimento;
    $telefone = $data->telefone;

    $stmt = $pdo->prepare("INSERT INTO usuários (email, senha, nascimento, telefone) VALUES (?, ?, ?, ?)");
    
    try {
        $stmt->execute([$email, $senha, $nascimento, $telefone]);
        echo json_encode(["status" => "success", "message" => "Usuário registrado com sucesso!"]);
    } catch(PDOException $e) {
        echo json_encode(["status" => "error", "message" => "Erro: " . $e->getMessage()]);
    }
}
?>
