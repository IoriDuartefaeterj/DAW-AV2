<?php
header("Content-Type: application/json");
require 'Configurações.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->email) && isset($data->senha)) {
    $email = $data->email;
    $senha = password_hash($data->senha, PASSWORD_DEFAULT); // Criptografia da senha
    $dob = $data->dob;
    $telefone = $data->telefone;

    $stmt = $pdo->prepare("INSERT INTO usuários (email, senha, dob, telefone) VALUES (?, ?, ?, ?)");
    
    try {
        $stmt->execute([$email, $senha, $dob, $telefone]);
        echo json_encode(["status" => "success", "message" => "Usuário registrado com sucesso!"]);
    } catch(PDOException $e) {
        echo json_encode(["status" => "error", "message" => "Erro: " . $e->getMessage()]);
    }
}
?>
