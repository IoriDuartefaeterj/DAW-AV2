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
    nome VARCHAR(100) NOT NULL,
    descrição TEXT,
    preço DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    icone VARCHAR(50) DEFAULT 'fa-sparkles'
);

CREATE TABLE IF NOT EXISTS profissionais (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    telefone VARCHAR(20),
    email VARCHAR(150),
    especialidade VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS promocoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL,
    descricao TEXT,
    desconto_percentual INT NOT NULL,
    validade DATE NOT NULL,
    ativa TINYINT(1) DEFAULT 1
);

CREATE TABLE IF NOT EXISTS agendamento (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuários_id INT,
    profissionais_id INT,
    serviços_id INT,
    data_de_agendamento DATE NOT NULL,
    tempo_de_agendamento TIME NOT NULL,
    status ENUM('Pendente', 'Confirmado', 'Concluido', 'Cancelado') DEFAULT 'Pendente',
    FOREIGN KEY (usuários_id) REFERENCES usuários(id) ON DELETE SET NULL,
    FOREIGN KEY (profissionais_id) REFERENCES profissionais(id) ON DELETE SET NULL,
    FOREIGN KEY (serviços_id) REFERENCES serviços(id) ON DELETE SET NULL
);

INSERT INTO serviços (nome, descrição, preço, icone) VALUES
('Corte de Cabelo', 'Cortes de cabelo especializados feitos por profissionais treinados.', 70.00, 'fa-scissors'),
('Maquiagem', 'Melhora da sua estética facial. Inclui limpeza de pele.', 120.00, 'fa-wand-magic-sparkles'),
('Bronzeamento', 'Câmaras de bronzeamento utilizadas e monitoradas por pessoas altamente qualificadas.', 95.00, 'fa-sun'),
('Massagem', 'Massagem feita com métodos especiais. Auxilia a relaxar e acabar com as dores.', 110.00, 'fa-spa'),
('Unha', 'Manicure e pintura de unha de ambos pé e mão.', 55.00, 'fa-hand-sparkles'),
('Depilação', 'Retiro de pelos do corpo indesejados. Pode ser feita à laser.', 85.00, 'fa-bolt');

INSERT INTO profissionais (nome, telefone, email, especialidade) VALUES
('José', '(21) 99999-0001', 'jose@salam.com', 'Cabeleireiro'),
('João', '(21) 99999-0002', 'joao@salam.com', 'Manicure'),
('Matheus', '(21) 99999-0003', 'matheus@salam.com', 'Manicure'),
('Maria', '(21) 99999-0004', 'maria@salam.com', 'Massagem'),
('Miriam', '(21) 99999-0005', 'miriam@salam.com', 'Sobrancelha'),
('Pedro', '(21) 99999-0006', 'pedro@salam.com', 'Barbeiro');
