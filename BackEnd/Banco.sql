CREATE DATABASE IF NOT EXISTS SalAM;
USE SalAM;

CREATE TABLE usuários (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    senha VARCHAR(255) NOT NULL,
    nascimento DATE,
    telefone VARCHAR(20),
    pontos INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE serviços (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descrição TEXT,
    preço DECIMAL(10,2)
);

CREATE TABLE profissionais (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    specialidade VARCHAR(100) NOT NULL
);

CREATE TABLE agendamento (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuários_id INT,
    profissionais_id INT,
    serviços_id INT,
    data_de_agendamento DATE,
    tempo_de_agendamento TIME,
    status ENUM('Pendente', 'Confirmado', 'Concluido') DEFAULT 'Pendente',
    FOREIGN KEY (usuários_id) REFERENCES usuários(id),
    FOREIGN KEY (profissionais_id) REFERENCES profissionais(id),
    FOREIGN KEY (serviços_id) REFERENCES serviços(id)
);
