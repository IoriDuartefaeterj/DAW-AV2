<?php
header("Content-Type: application/json; charset=UTF-8");
session_start();
require 'Configurações.php';

$action = $_GET['action'] ?? '';
$data = json_decode(file_get_contents("php://input"), true);

try {
    switch ($action) {
        case 'listar_servicos':
            $stmt = $pdo->query("SELECT * FROM serviços ORDER BY id DESC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'salvar_servico':
            if (!empty($data['id'])) {
                $stmt = $pdo->prepare("UPDATE serviços SET nome=?, descrição=?, preço=?, icone=? WHERE id=?");
                $stmt->execute([$data['nome'], $data['descricao'], $data['preco'], $data['icone'], $data['id']]);
            } else {
                $stmt = $pdo->prepare("INSERT INTO serviços (nome, descrição, preço, icone) VALUES (?, ?, ?, ?)");
                $stmt->execute([$data['nome'], $data['descricao'], $data['preco'], $data['icone'] ?? 'fa-sparkles']);
            }
            echo json_encode(["status" => "success", "message" => "Serviço salvo com sucesso!"]);
            break;

        case 'excluir_servico':
            $stmt = $pdo->prepare("DELETE FROM serviços WHERE id=?");
            $stmt->execute([$data['id']]);
            echo json_encode(["status" => "success", "message" => "Serviço removido!"]);
            break;

        case 'listar_profissionais':
            $stmt = $pdo->query("SELECT * FROM profissionais ORDER BY id DESC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'adicionar_profissional':
            $stmt = $pdo->prepare("INSERT INTO profissionais (nome, telefone, email, especialidade) VALUES (?, ?, ?, ?)");
            $stmt->execute([$data['nome'], $data['telefone'], $data['email'], $data['especialidade']]);
            echo json_encode(["status" => "success", "message" => "Profissional adicionado!"]);
            break;

        case 'remover_profissional':
            $stmt = $pdo->prepare("DELETE FROM profissionais WHERE id=?");
            $stmt->execute([$data['id']]);
            echo json_encode(["status" => "success", "message" => "Profissional removido!"]);
            break;

        case 'listar_promocoes':
            $stmt = $pdo->query("SELECT * FROM promocoes ORDER BY validade ASC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'adicionar_promocao':
            $stmt = $pdo->prepare("INSERT INTO promocoes (titulo, descricao, desconto_percentual, validade) VALUES (?, ?, ?, ?)");
            $stmt->execute([$data['titulo'], $data['descricao'], $data['desconto'], $data['validade']]);
            echo json_encode(["status" => "success", "message" => "Promoção criada!"]);
            break;

        case 'remover_promocao':
            $stmt = $pdo->prepare("DELETE FROM promocoes WHERE id=?");
            $stmt->execute([$data['id']]);
            echo json_encode(["status" => "success", "message" => "Promoção removida!"]);
            break;
-
        case 'listar_agendamentos':
            $sql = "SELECT a.id, a.data_de_agendamento, a.tempo_de_agendamento, a.status,
                           COALESCE(u.email, 'Cliente Balcão') AS cliente,
                           COALESCE(p.nome, 'Não atribuído') AS profissional,
                           COALESCE(s.nome, 'Serviço removido') AS servico
                    FROM agendamento a
                    LEFT JOIN usuários u ON a.usuários_id = u.id
                    LEFT JOIN profissionais p ON a.profissionais_id = p.id
                    LEFT JOIN serviços s ON a.serviços_id = s.id
                    ORDER BY a.data_de_agendamento DESC, a.tempo_de_agendamento ASC";
            $stmt = $pdo->query($sql);
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'cancelar_agendamento':
            $stmt = $pdo->prepare("UPDATE agendamento SET status = 'Cancelado' WHERE id = ?");
            $stmt->execute([$data['id']]);
            echo json_encode(["status" => "success", "message" => "Horário cancelado!"]);
            break;

        default:
            echo json_encode(["status" => "error", "message" => "Ação inválida."]);
    }
} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>
