CREATE DATABASE IF NOT EXISTS SalAM CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE SalAM;

CREATE TABLE IF NOT EXISTS usuários (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    senha VARCHAR(255) NOT NULL,
    nascimento DATE,
    telefone VARCHAR(20),
    pontos INT DEFAULT 0,
    is_admin TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS serviços (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) UNIQUE NOT NULL,
    descrição TEXT,
    preço DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    icone VARCHAR(50) DEFAULT 'fa-sparkles'
);

CREATE TABLE IF NOT EXISTS profissionais (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    telefone VARCHAR(20),
    email VARCHAR(150) UNIQUE NOT NULL,
    especialidade VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS promocoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(100) UNIQUE NOT NULL,
    descricao TEXT,
    desconto_percentual INT NOT NULL,
    validade DATE NOT NULL,
    ativa TINYINT(1) DEFAULT 1
);

CREATE TABLE IF NOT EXISTS profissional_servicos (
    profissional_id INT NOT NULL,
    servico_id INT NOT NULL,
    PRIMARY KEY (profissional_id, servico_id),
    FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE CASCADE,
    FOREIGN KEY (servico_id) REFERENCES serviços(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS agendamento (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuários_id INT,
    cliente_nome VARCHAR(100) NULL,
    cliente_telefone VARCHAR(20) NULL,
    profissionais_id INT,
    serviços_id INT,
    data_de_agendamento DATE NOT NULL,
    tempo_de_agendamento TIME NOT NULL,
    status ENUM('Pendente', 'Confirmado', 'Concluido', 'Cancelado') DEFAULT 'Pendente',
    KEY idx_agenda_horario (profissionais_id, data_de_agendamento, tempo_de_agendamento),
    FOREIGN KEY (usuários_id) REFERENCES usuários(id) ON DELETE SET NULL,
    FOREIGN KEY (profissionais_id) REFERENCES profissionais(id) ON DELETE SET NULL,
    FOREIGN KEY (serviços_id) REFERENCES serviços(id) ON DELETE SET NULL
);

UPDATE IGNORE agendamento a
JOIN serviços d ON a.serviços_id = d.id
JOIN (SELECT nome, MIN(id) AS keep_id FROM serviços GROUP BY nome) k ON k.nome = d.nome
SET a.serviços_id = k.keep_id
WHERE d.id <> k.keep_id;

UPDATE IGNORE agendamento a
JOIN profissionais d ON a.profissionais_id = d.id
JOIN (SELECT email, MIN(id) AS keep_id FROM profissionais GROUP BY email) k ON k.email = d.email
SET a.profissionais_id = k.keep_id
WHERE d.id <> k.keep_id;

DELETE s1 FROM serviços s1 INNER JOIN serviços s2 ON s1.nome = s2.nome AND s1.id > s2.id;
DELETE p1 FROM profissionais p1 INNER JOIN profissionais p2 ON p1.email = p2.email AND p1.id > p2.id;
DELETE m1 FROM promocoes m1 INNER JOIN promocoes m2 ON m1.titulo = m2.titulo AND m1.id > m2.id;

SET @tem := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'serviços'
               AND column_name = 'nome' AND seq_in_index = 1 AND non_unique = 0);
SET @sql := IF(@tem = 0, 'ALTER TABLE serviços ADD UNIQUE INDEX uk_servico_nome (nome)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @tem := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'profissionais'
               AND column_name = 'email' AND seq_in_index = 1 AND non_unique = 0);
SET @sql := IF(@tem = 0, 'ALTER TABLE profissionais ADD UNIQUE INDEX uk_profissional_email (email)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @tem := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'promocoes'
               AND column_name = 'titulo' AND seq_in_index = 1 AND non_unique = 0);
SET @sql := IF(@tem = 0, 'ALTER TABLE promocoes ADD UNIQUE INDEX uk_promocao_titulo (titulo)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @tem := (SELECT COUNT(*) FROM information_schema.columns
             WHERE table_schema = DATABASE() AND table_name = 'agendamento' AND column_name = 'cliente_nome');
SET @sql := IF(@tem = 0, 'ALTER TABLE agendamento ADD COLUMN cliente_nome VARCHAR(100) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @tem := (SELECT COUNT(*) FROM information_schema.columns
             WHERE table_schema = DATABASE() AND table_name = 'agendamento' AND column_name = 'cliente_telefone');
SET @sql := IF(@tem = 0, 'ALTER TABLE agendamento ADD COLUMN cliente_telefone VARCHAR(20) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @tem := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'agendamento' AND index_name = 'idx_agenda_horario');
SET @sql := IF(@tem = 0, 'ALTER TABLE agendamento ADD INDEX idx_agenda_horario (profissionais_id, data_de_agendamento, tempo_de_agendamento)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @tem := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'agendamento' AND index_name = 'uk_agenda_horario');
SET @sql := IF(@tem > 0, 'ALTER TABLE agendamento DROP INDEX uk_agenda_horario', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

INSERT IGNORE INTO serviços (nome, descrição, preço, icone) VALUES
('Corte de Cabelo', 'Cortes de cabelo especializados feitos por profissionais treinados.', 70.00, 'fa-scissors'),
('Maquiagem', 'Melhora da sua estética facial. Inclui limpeza de pele.', 120.00, 'fa-wand-magic-sparkles'),
('Bronzeamento', 'Câmaras de bronzeamento utilizadas e monitoradas por pessoas altamente qualificadas.', 95.00, 'fa-sun'),
('Massagem', 'Massagem feita com métodos especiais. Auxilia a relaxar e acabar com as dores.', 110.00, 'fa-spa'),
('Unha', 'Manicure e pintura de unha de ambos pé e mão.', 55.00, 'fa-hand-sparkles'),
('Depilação', 'Retiro de pelos do corpo indesejados. Pode ser feita à laser.', 85.00, 'fa-bolt');

INSERT IGNORE INTO profissionais (nome, telefone, email, especialidade) VALUES
('José', '(21) 99999-0001', 'jose@salam.com', 'Cabeleireiro'),
('João', '(21) 99999-0002', 'joao@salam.com', 'Manicure'),
('Matheus', '(21) 99999-0003', 'matheus@salam.com', 'Manicure'),
('Maria', '(21) 99999-0004', 'maria@salam.com', 'Massagem'),
('Miriam', '(21) 99999-0005', 'miriam@salam.com', 'Sobrancelha'),
('Pedro', '(21) 99999-0006', 'pedro@salam.com', 'Barbeiro');

INSERT IGNORE INTO profissional_servicos (profissional_id, servico_id)
SELECT p.id, s.id
FROM profissionais p
JOIN serviços s ON (
    (p.email = 'jose@salam.com'    AND s.nome = 'Corte de Cabelo') OR
    (p.email = 'pedro@salam.com'   AND s.nome = 'Corte de Cabelo') OR
    (p.email = 'joao@salam.com'    AND s.nome = 'Unha') OR
    (p.email = 'matheus@salam.com' AND s.nome = 'Unha') OR
    (p.email = 'maria@salam.com'   AND s.nome = 'Massagem') OR
    (p.email = 'miriam@salam.com'  AND s.nome IN ('Maquiagem', 'Depilação'))
);