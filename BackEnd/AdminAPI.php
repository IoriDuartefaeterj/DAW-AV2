<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);
header("Content-Type: application/json; charset=UTF-8");
session_start();

require_once __DIR__ . '/Configurações.php';

$action = $_GET['action'] ?? '';
$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true) ?? [];

try {
    switch ($action) {
        case 'listar_servicos':
            $stmt = $pdo->query("SELECT * FROM serviços ORDER BY id DESC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'salvar_servico':
            $id = $data['id'] ?? '';
            $nome = $data['nome'] ?? '';
            $descricao = $data['descricao'] ?? '';
            $preco = $data['preco'] ?? 0;
            $icone = $data['icone'] ?? 'fa-sparkles';

            if (!empty($id)) {
                $stmt = $pdo->prepare("UPDATE serviços SET nome=?, descrição=?, preço=?, icone=? WHERE id=?");
                $stmt->execute([$nome, $descricao, $preco, $icone, $id]);
            } else {
                $stmt = $pdo->prepare("INSERT INTO serviços (nome, descrição, preço, icone) VALUES (?, ?, ?, ?)");
                $stmt->execute([$nome, $descricao, $preco, $icone]);
            }
            echo json_encode(["status" => "success", "message" => "Serviço salvo com sucesso!"]);
            break;

        case 'excluir_servico':
            $stmt = $pdo->prepare("DELETE FROM serviços WHERE id=?");
            $stmt->execute([$data['id'] ?? 0]);
            echo json_encode(["status" => "success", "message" => "Serviço removido!"]);
            break;

        case 'listar_profissionais':
            $stmt = $pdo->query("SELECT * FROM profissionais ORDER BY id DESC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'adicionar_profissional':
            $stmt = $pdo->prepare("INSERT INTO profissionais (nome, telefone, email, especialidade) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                $data['nome'] ?? '',
                $data['telefone'] ?? '',
                $data['email'] ?? '',
                $data['especialidade'] ?? ''
            ]);
            echo json_encode(["status" => "success", "message" => "Profissional adicionado!"]);
            break;

        case 'remover_profissional':
            $stmt = $pdo->prepare("DELETE FROM profissionais WHERE id=?");
            $stmt->execute([$data['id'] ?? 0]);
            echo json_encode(["status" => "success", "message" => "Profissional removido!"]);
            break;

        case 'listar_promocoes':
            $stmt = $pdo->query("SELECT * FROM promocoes ORDER BY id DESC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'adicionar_promocao':
            $stmt = $pdo->prepare("INSERT INTO promocoes (titulo, descricao, desconto_percentual, validade) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                $data['titulo'] ?? '',
                $data['descricao'] ?? '',
                $data['desconto'] ?? 0,
                $data['validade'] ?? date('Y-m-d')
            ]);
            echo json_encode(["status" => "success", "message" => "Promoção criada!"]);
            break;

        case 'remover_promocao':
            $stmt = $pdo->prepare("DELETE FROM promocoes WHERE id=?");
            $stmt->execute([$data['id'] ?? 0]);
            echo json_encode(["status" => "success", "message" => "Promoção removida!"]);
            break;

        case 'listar_agendamentos':
            $sql = "SELECT a.id, a.data_de_agendamento, a.tempo_de_agendamento, a.status,
                           COALESCE(u.email, 'Cliente') AS cliente,
                           COALESCE(p.nome, 'Não atribuído') AS profissional,
                           COALESCE(s.nome, 'Serviço') AS servico
                    FROM agendamento a
                    LEFT JOIN usuários u ON a.usuários_id = u.id
                    LEFT JOIN profissionais p ON a.profissionais_id = p.id
                    LEFT JOIN serviços s ON a.serviços_id = s.id
                    ORDER BY a.id DESC";
            $stmt = $pdo->query($sql);
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'cancelar_agendamento':
            $stmt = $pdo->prepare("UPDATE agendamento SET status = 'Cancelado' WHERE id = ?");
            $stmt->execute([$data['id'] ?? 0]);
            echo json_encode(["status" => "success", "message" => "Horário cancelado!"]);
            break;

        default:
            echo json_encode(["status" => "error", "message" => "Ação inválida: " . $action]);
            break;
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
