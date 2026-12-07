<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);
header("Content-Type: application/json; charset=UTF-8");
date_default_timezone_set('America/Sao_Paulo');
session_start();

require_once __DIR__ . '/Configurações.php';

$action = $_GET['action'] ?? '';
$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true) ?? [];

function jaExiste(PDO $pdo, string $tabela, string $coluna, string $valor, int $ignorarId = 0): bool {
    $stmt = $pdo->prepare("SELECT 1 FROM `$tabela` WHERE TRIM(`$coluna`) = TRIM(?) AND id <> ? LIMIT 1");
    $stmt->execute([$valor, $ignorarId]);
    return (bool) $stmt->fetchColumn();
}

function erro(string $mensagem): void {
    echo json_encode(["status" => "error", "message" => $mensagem]);
}

class ErroValidacao extends Exception {}

const STATUS_AGENDAMENTO = ['Pendente', 'Confirmado', 'Concluido', 'Cancelado'];

function emTransacao(PDO $pdo, callable $fn) {
    $pdo->beginTransaction();
    try {
        $resultado = $fn();
        $pdo->commit();
        return $resultado;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

function servicosPorProfissional(PDO $pdo): array {
    $sql = "SELECT ps.profissional_id, s.id, s.nome
            FROM profissional_servicos ps
            JOIN serviços s ON s.id = ps.servico_id
            ORDER BY s.nome";
    $mapa = [];
    foreach ($pdo->query($sql)->fetchAll() as $r) {
        $mapa[(int) $r['profissional_id']][] = ['id' => (int) $r['id'], 'nome' => $r['nome']];
    }
    return $mapa;
}

function sincronizarServicos(PDO $pdo, int $profissionalId, $ids): void {
    if (!is_array($ids)) {
        $ids = [];
    }
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids), function ($v) {
        return $v > 0;
    })));

    if (count($ids) === 0) {
        throw new ErroValidacao("Selecione ao menos um serviço que o profissional realiza.");
    }

    $marcas = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM serviços WHERE id IN ($marcas)");
    $stmt->execute($ids);
    if ((int) $stmt->fetchColumn() !== count($ids)) {
        throw new ErroValidacao("Um dos serviços selecionados não existe mais. Recarregue a página.");
    }

    $pdo->prepare("DELETE FROM profissional_servicos WHERE profissional_id = ?")->execute([$profissionalId]);
    $ins = $pdo->prepare("INSERT INTO profissional_servicos (profissional_id, servico_id) VALUES (?, ?)");
    foreach ($ids as $servicoId) {
        $ins->execute([$profissionalId, $servicoId]);
    }
}

function salvarAgendamento(PDO $pdo, array $data): string {
    $id        = (int) ($data['id'] ?? 0);
    $cliente   = trim((string) ($data['cliente_nome'] ?? ''));
    $telefone  = trim((string) ($data['cliente_telefone'] ?? ''));
    $servicoId = (int) ($data['servico_id'] ?? 0);
    $profId    = (int) ($data['profissional_id'] ?? 0);
    $dataAg    = trim((string) ($data['data'] ?? ''));
    $hora      = trim((string) ($data['hora'] ?? ''));
    $status    = (string) ($data['status'] ?? 'Pendente');

    if ($cliente === '') {
        throw new ErroValidacao("Informe o nome do cliente.");
    }
    if ($servicoId <= 0) {
        throw new ErroValidacao("Escolha o serviço.");
    }
    if ($profId <= 0) {
        throw new ErroValidacao("Escolha o profissional.");
    }
    $dt = DateTime::createFromFormat('Y-m-d', $dataAg);
    if (!$dt || $dt->format('Y-m-d') !== $dataAg) {
        throw new ErroValidacao("Data inválida.");
    }
    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $hora)) {
        throw new ErroValidacao("Horário inválido.");
    }
    $hora = substr($hora, 0, 5) . ':00';
    if (!in_array($status, STATUS_AGENDAMENTO, true)) {
        throw new ErroValidacao("Status inválido.");
    }

    return emTransacao($pdo, function () use ($pdo, $id, $cliente, $telefone, $servicoId, $profId, $dataAg, $hora, $dt, $status) {
        $stmt = $pdo->prepare("SELECT nome FROM profissionais WHERE id = ? FOR UPDATE");
        $stmt->execute([$profId]);
        $prof = $stmt->fetch();
        if (!$prof) {
            throw new ErroValidacao("Profissional não encontrado.");
        }

        $stmt = $pdo->prepare("SELECT nome FROM serviços WHERE id = ?");
        $stmt->execute([$servicoId]);
        $serv = $stmt->fetch();
        if (!$serv) {
            throw new ErroValidacao("Serviço não encontrado.");
        }

        $stmt = $pdo->prepare("SELECT 1 FROM profissional_servicos WHERE profissional_id = ? AND servico_id = ?");
        $stmt->execute([$profId, $servicoId]);
        if (!$stmt->fetchColumn()) {
            throw new ErroValidacao("{$prof['nome']} não realiza o serviço \"{$serv['nome']}\". Escolha outro profissional.");
        }

        if ($id === 0 && $status !== 'Cancelado' && $status !== 'Concluido' && "$dataAg $hora" < date('Y-m-d H:i:s')) {
            throw new ErroValidacao("Esse horário já passou. Escolha uma data e hora futuras.");
        }

        if ($status !== 'Cancelado') {
            $stmt = $pdo->prepare(
                "SELECT 1 FROM agendamento
                 WHERE profissionais_id = ? AND data_de_agendamento = ? AND tempo_de_agendamento = ?
                   AND status <> 'Cancelado' AND id <> ? LIMIT 1"
            );
            $stmt->execute([$profId, $dataAg, $hora, $id]);
            if ($stmt->fetchColumn()) {
                throw new ErroValidacao(
                    "{$prof['nome']} já tem um horário marcado em " . $dt->format('d/m/Y') . " às " . substr($hora, 0, 5) . "."
                );
            }
        }

        if ($id > 0) {
            $stmt = $pdo->prepare("SELECT 1 FROM agendamento WHERE id = ?");
            $stmt->execute([$id]);
            if (!$stmt->fetchColumn()) {
                throw new ErroValidacao("Agendamento não encontrado. Recarregue a página.");
            }
            $stmt = $pdo->prepare(
                "UPDATE agendamento
                 SET cliente_nome = ?, cliente_telefone = ?, serviços_id = ?, profissionais_id = ?,
                     data_de_agendamento = ?, tempo_de_agendamento = ?, status = ?
                 WHERE id = ?"
            );
            $stmt->execute([$cliente, $telefone, $servicoId, $profId, $dataAg, $hora, $status, $id]);
            return "Agendamento atualizado!";
        }

        $stmt = $pdo->prepare(
            "INSERT INTO agendamento
                (cliente_nome, cliente_telefone, serviços_id, profissionais_id, data_de_agendamento, tempo_de_agendamento, status)
             VALUES (?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([$cliente, $telefone, $servicoId, $profId, $dataAg, $hora, $status]);
        return "Agendamento criado!";
    });
}

try {
    switch ($action) {
        case 'listar_servicos':
            $stmt = $pdo->query("SELECT * FROM serviços ORDER BY id DESC");
            echo json_encode(["status" => "success", "data" => $stmt->fetchAll()]);
            break;

        case 'salvar_servico':
            $id = (int) ($data['id'] ?? 0);
            $nome = trim($data['nome'] ?? '');
            $descricao = $data['descricao'] ?? '';
            $preco = $data['preco'] ?? 0;
            $icone = $data['icone'] ?? 'fa-sparkles';

            if ($nome === '') {
                erro("Informe o nome do serviço.");
                break;
            }
            if (jaExiste($pdo, 'serviços', 'nome', $nome, $id)) {
                erro("Já existe um serviço chamado \"$nome\".");
                break;
            }

            if ($id > 0) {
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
            $profissionais = $pdo->query("SELECT * FROM profissionais ORDER BY id DESC")->fetchAll();
            $mapa = servicosPorProfissional($pdo);
            foreach ($profissionais as &$prof) {
                $prof['servicos'] = $mapa[(int) $prof['id']] ?? [];
            }
            unset($prof);
            echo json_encode(["status" => "success", "data" => $profissionais]);
            break;

        case 'adicionar_profissional':
            $nome = trim($data['nome'] ?? '');
            $email = trim($data['email'] ?? '');

            if ($nome === '' || $email === '') {
                erro("Informe nome e e-mail do profissional.");
                break;
            }
            if (jaExiste($pdo, 'profissionais', 'email', $email)) {
                erro("Já existe um profissional com o e-mail \"$email\".");
                break;
            }

            emTransacao($pdo, function () use ($pdo, $nome, $email, $data) {
                $stmt = $pdo->prepare("INSERT INTO profissionais (nome, telefone, email, especialidade) VALUES (?, ?, ?, ?)");
                $stmt->execute([
                    $nome,
                    $data['telefone'] ?? '',
                    $email,
                    $data['especialidade'] ?? ''
                ]);
                sincronizarServicos($pdo, (int) $pdo->lastInsertId(), $data['servicos'] ?? []);
            });
            echo json_encode(["status" => "success", "message" => "Profissional adicionado!"]);
            break;

        case 'atualizar_servicos_profissional':
            $profId = (int) ($data['id'] ?? 0);
            emTransacao($pdo, function () use ($pdo, $profId, $data) {
                $stmt = $pdo->prepare("SELECT 1 FROM profissionais WHERE id = ?");
                $stmt->execute([$profId]);
                if (!$stmt->fetchColumn()) {
                    throw new ErroValidacao("Profissional não encontrado.");
                }
                sincronizarServicos($pdo, $profId, $data['servicos'] ?? []);
            });
            echo json_encode(["status" => "success", "message" => "Serviços do profissional atualizados!"]);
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
            $titulo = trim($data['titulo'] ?? '');

            if ($titulo === '') {
                erro("Informe o título da promoção.");
                break;
            }
            if (jaExiste($pdo, 'promocoes', 'titulo', $titulo)) {
                erro("Já existe uma promoção chamada \"$titulo\".");
                break;
            }

            $stmt = $pdo->prepare("INSERT INTO promocoes (titulo, descricao, desconto_percentual, validade) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                $titulo,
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
                           a.cliente_nome, a.cliente_telefone, u.email AS cliente_email,
                           a.profissionais_id AS profissional_id,
                           a.serviços_id AS servico_id,
                           COALESCE(NULLIF(TRIM(a.cliente_nome), ''), u.email, 'Cliente') AS cliente,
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

        case 'salvar_agendamento':
            $mensagem = salvarAgendamento($pdo, $data);
            echo json_encode(["status" => "success", "message" => $mensagem]);
            break;

        case 'excluir_agendamento':
            $stmt = $pdo->prepare("DELETE FROM agendamento WHERE id = ?");
            $stmt->execute([(int) ($data['id'] ?? 0)]);
            echo json_encode(["status" => "success", "message" => "Agendamento removido!"]);
            break;

        case 'cancelar_agendamento':
            $stmt = $pdo->prepare("UPDATE agendamento SET status = 'Cancelado' WHERE id = ?");
            $stmt->execute([$data['id'] ?? 0]);
            echo json_encode(["status" => "success", "message" => "Horário cancelado!"]);
            break;

        default:
            erro("Ação inválida: " . $action);
            break;
    }
} catch (ErroValidacao $e) {
    erro($e->getMessage());
} catch (PDOException $e) {

    if (($e->errorInfo[1] ?? 0) == 1062) {
        erro("Este registro já existe.");
    } else {
        http_response_code(500);
        erro($e->getMessage());
    }
} catch (Throwable $e) {
    http_response_code(500);
    erro($e->getMessage());
}
?>