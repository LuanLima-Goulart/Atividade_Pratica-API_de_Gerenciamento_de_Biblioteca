DROP DATABASE IF EXISTS Biblioteca;
CREATE DATABASE Biblioteca;
USE Biblioteca;

CREATE TABLE Autores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome_completo VARCHAR(80) NOT NULL,
    nacionalidade VARCHAR(80) NOT NULL,
    data_nascimento DATE
);

CREATE TABLE Livros (
    id INT PRIMARY KEY AUTO_INCREMENT,
    título VARCHAR(200) NOT NULL,
    subtitulo VARCHAR(200) NULL,
    estado_publicacao VARCHAR(80) NULL,
    capa LONGTEXT NULL,
    conteudo LONGTEXT NULL,
    data_lancamento DATE NULL,
    faixa_etaria VARCHAR(40) NULL,
    preco DECIMAL(10, 2) NULL DEFAULT 0.00,
    idioma VARCHAR(60) NULL,
    isbn VARCHAR(20) NULL UNIQUE,
    ano_publicacao YEAR NULL,
    numero_paginas INT NOT NULL DEFAULT 0,
    sinopse TEXT NULL,
    criado_por INT NULL
);

CREATE TABLE Generos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(80) NOT NULL UNIQUE,
    imagem TEXT NULL
);

CREATE TABLE Usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome_completo VARCHAR(150) NOT NULL,
    cpf VARBINARY(32) NOT NULL,
    cpf_iv BINARY(12) NOT NULL,
    cpf_tag BINARY(16) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    telefone BIGINT UNIQUE NOT NULL,
    data_nascimento DATE NOT NULL,
    senha_hash BINARY(64) NOT NULL,
    senha_salt BINARY(16) NOT NULL,
    tipo ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario',
    saldo DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    foto_perfil TEXT NULL
);

ALTER TABLE Livros
ADD CONSTRAINT FK_Livros_Usuario FOREIGN KEY (criado_por) REFERENCES Usuarios(id) ON DELETE SET NULL;

CREATE TABLE Autores_Livros (
    autores_id INT NOT NULL,
    livros_id INT NOT NULL,
    PRIMARY KEY (autores_id, livros_id),
    CONSTRAINT FK_AutoresLivros_Autor FOREIGN KEY (autores_id) REFERENCES Autores(id) ON DELETE CASCADE,
    CONSTRAINT FK_AutoresLivros_Livro FOREIGN KEY (livros_id) REFERENCES Livros(id) ON DELETE CASCADE
);

CREATE TABLE Emprestimos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    data_emprestimo DATE NOT NULL,
    data_devolucao DATE NOT NULL,
    usuarios_id INT NOT NULL,
    livros_id INT NOT NULL,
    CONSTRAINT FK_Emprestimos_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE,
    CONSTRAINT FK_Emprestimos_Livro FOREIGN KEY (livros_id) REFERENCES Livros(id) ON DELETE CASCADE
);

CREATE TABLE Livros_Generos (
    livros_id INT NOT NULL,
    generos_id INT NOT NULL,
    PRIMARY KEY (livros_id, generos_id),
    CONSTRAINT FK_LivrosGeneros_Livro FOREIGN KEY (livros_id) REFERENCES Livros(id) ON DELETE CASCADE,
    CONSTRAINT FK_LivrosGeneros_Genero FOREIGN KEY (generos_id) REFERENCES Generos(id) ON DELETE CASCADE
);

CREATE TABLE Compras (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuarios_id INT NOT NULL,
    livros_id INT NOT NULL,
    valor_pago DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    data_compra DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY UQ_Compras_Usuario_Livro (usuarios_id, livros_id),
    CONSTRAINT FK_Compras_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE,
    CONSTRAINT FK_Compras_Livro FOREIGN KEY (livros_id) REFERENCES Livros(id) ON DELETE CASCADE
);

CREATE TABLE Notificacoes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuarios_id INT NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    mensagem TEXT NOT NULL,
    lida TINYINT(1) NOT NULL DEFAULT 0,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Notificacoes_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
);

CREATE TABLE Solicitacoes_Musicas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuarios_id INT NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    nome_arquivo VARCHAR(255) NOT NULL,
    caminho_arquivo TEXT NOT NULL,
    status ENUM('pendente', 'aprovada', 'recusada') NOT NULL DEFAULT 'pendente',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_SolicitacoesMusicas_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
);

CREATE TABLE Solicitacoes_Generos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuarios_id INT NOT NULL,
    nome_genero VARCHAR(80) NOT NULL,
    status ENUM('pendente', 'aprovada', 'recusada') NOT NULL DEFAULT 'pendente',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_SolicitacoesGeneros_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
);

CREATE TABLE Mensagens_Suporte (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuarios_id INT NOT NULL,
    remetente_tipo ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario',
    mensagem TEXT NOT NULL,
    respondido TINYINT(1) NOT NULL DEFAULT 0,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_MensagensSuporte_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
);

INSERT INTO Autores (nome_completo, nacionalidade, data_nascimento) VALUES
('Jorge R. R. Serasa', 'Brasileiro (Endividado)', '1948-09-20'),
('Pablo Coach Quântico', 'Faria Limer', '1985-04-01'),
('J.K. Rolando Lero', 'Cancelada', '1965-07-31'),
('Desenvolvedor Sênior de Taubaté', 'Cidadão do StackOverflow', '1995-10-31'),
('Akira Toriyama', 'Japonesa', '1955-04-05'),
('Toyotaro', 'Japonesa', '1978-05-17');

INSERT INTO Generos (nome, imagem) VALUES
('Fantasia Financeira', NULL),
('Charlatanismo (Autoajuda)', NULL),
('Horror Tributário', NULL),
('Tortura Psicológica (TI)', NULL),
('Sci-Fi', '../assets/Sci-Fi.jpg'),
('Fantasia', '../assets/Fantasia.jpg'),
('Ação', '../assets/Ação.jpg'),
('Comédia', '../assets/Comédia.jpg'),
('Terror', '../assets/Terror.jpg'),
('Aventura', '../assets/Aventura.jpg'),
('Mangá', '/uploads/generos/genero_1796928576185_67231.jpg');

INSERT INTO Usuarios (id, nome_completo, cpf, cpf_iv, cpf_tag, email, telefone, data_nascimento, senha_hash, senha_salt, tipo, saldo) VALUES
(1, 'Zé do Calote', 0x6c9d5ab2423ccdac47345e8e0d5a, 0x3a2dcb2853db28863a8367b8, 0x5fec0b99571ab6b2eea64454ee3d173a, 'ze.calote@email.com', 11999991111, '1980-01-01', 0x63b91cd54bb2184c917f1084070ce443a982e9bff0fd59be30404114fc1b37a54f9cf158c4941dd3136feb7e63c12eef8489af36b726b51624867cb2a82037d5, 0x9c261d00f697f06e6a15ebe642f3c371, 'usuario', 0.00),
(2, 'Enzo do Instagram', 0x16f9185aa1a815bce0ad08592c49, 0xaeeb1daf13b5e3d57c98aa1a, 0xd677633e39fb2f0ed875a162e951b6b6, 'enzo.investidor@email.com', 11988882222, '2004-06-15', 0x2490ac9b90992464069fca2fc3f058ba6ca3073ee613b39bdaa6fb305a1b2b0335d8c0506bfede2c92588919f63c0203d13b6a19672cc25f6baae450c5340a03, 0xa0245b3d0d6a3413207febfb04dc98bd, 'usuario', 0.00),
(3, 'Desenvolvedor Cansado', 0x69d988d872f9906cac7340b01c57, 0x90953227e18892669e000338, 0x67305170b1aca0c4a9f371a31a52f6f7, 'dev.junior@email.com', 11977773333, '1998-12-05', 0x53d058d46d66d9035b12ffbae29769e83c4a8eb3a4d97bf361d9d6a082a560f6e6e1c6f7e9b6ce43d323a1c60d2164c8f8dbc29792108da0fae5619b53664683, 0x5b367691bf0dcac63c152cb012e99ce0, 'usuario', 0.00);

INSERT INTO Usuarios (nome_completo, cpf, cpf_iv, cpf_tag, email, telefone, data_nascimento, senha_hash, senha_salt, tipo, saldo)
SELECT
    'Administrador Foda-se',
    0x2300a684479a017ae870d0,
    0x8aeaca0efa8d102c168c7275,
    0xc18ee96cc02b60a486f884f6951146d8,
    'fodase@gmail.com',
    11900000000,
    '1990-01-01',
    0xe8ba195da7cd3af68551c9d4404511f43c6ec717444baec276fbac327ca573a72819a5a08ec1f91befa0a1d38158761bd945620cd70ce9bcbe8eb02ad1f18002,
    0x95e7866f1d28cb0c7db7717321852eba,
    'admin',
    0.00
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Usuarios WHERE email = 'fodase@gmail.com');

INSERT INTO Livros (
    título, subtitulo, estado_publicacao, capa, conteudo,
    data_lancamento, faixa_etaria, preco, idioma,
    isbn, ano_publicacao, numero_paginas, sinopse, criado_por
)
SELECT
    'Dragon Ball Super - Capítulo 1',
    'O Sonho Profético do Deus da Destruição',
    'Publicado',
    '/uploads/capas/dbs_cap1_capa.webp',
    '{"tipo":"imagens","paginas":["/uploads/livros/dbs_cap1/dbs_cap1_01.webp","/uploads/livros/dbs_cap1/dbs_cap1_02.webp","/uploads/livros/dbs_cap1/dbs_cap1_03.webp","/uploads/livros/dbs_cap1/dbs_cap1_04.webp","/uploads/livros/dbs_cap1/dbs_cap1_05.webp","/uploads/livros/dbs_cap1/dbs_cap1_06.webp","/uploads/livros/dbs_cap1/dbs_cap1_07.webp","/uploads/livros/dbs_cap1/dbs_cap1_08.webp","/uploads/livros/dbs_cap1/dbs_cap1_09.webp","/uploads/livros/dbs_cap1/dbs_cap1_10.webp","/uploads/livros/dbs_cap1/dbs_cap1_11.webp","/uploads/livros/dbs_cap1/dbs_cap1_12.webp","/uploads/livros/dbs_cap1/dbs_cap1_13.webp","/uploads/livros/dbs_cap1/dbs_cap1_14.webp","/uploads/livros/dbs_cap1/dbs_cap1_15.webp","/uploads/livros/dbs_cap1/dbs_cap1_16.webp","/uploads/livros/dbs_cap1/dbs_cap1_17.webp","/uploads/livros/dbs_cap1/dbs_cap1_18.webp","/uploads/livros/dbs_cap1/dbs_cap1_19.webp","/uploads/livros/dbs_cap1/dbs_cap1_20.webp","/uploads/livros/dbs_cap1/dbs_cap1_21.webp"]}',
    '2015-06-20',
    '12+',
    0.00,
    'Português',
    '9784088806617',
    2015,
    21,
    'Após a batalha contra Majin Buu, a paz finalmente retorna à Terra. Enquanto Goku trabalha para sustentar sua família e sonha em voltar a treinar, Bills, o Deus da Destruição, desperta após um sonho profético sobre um poderoso adversário conhecido como Deus Super Saiyajin.',
    (SELECT id FROM Usuarios WHERE email = 'fodase@gmail.com' LIMIT 1)
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Livros WHERE título = 'Dragon Ball Super - Capítulo 1');

INSERT IGNORE INTO Autores_Livros (autores_id, livros_id)
SELECT a.id, l.id
FROM Autores a
INNER JOIN Livros l ON l.título = 'Dragon Ball Super - Capítulo 1'
WHERE a.nome_completo IN ('Akira Toriyama', 'Toyotaro');

INSERT IGNORE INTO Livros_Generos (livros_id, generos_id)
SELECT l.id, g.id
FROM Livros l
INNER JOIN Generos g ON g.nome IN ('Mangá', 'Ação', 'Aventura', 'Fantasia', 'Comédia', 'Sci-Fi')
WHERE l.título = 'Dragon Ball Super - Capítulo 1';
