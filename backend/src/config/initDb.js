const db = require("./db");
const { gerarHashSenha } = require("../utils/crypto/hash");
const { criptografar } = require("../utils/crypto/criptografia");

const IMAGENS_GENEROS_PADRAO = {
    "Sci-Fi": "../assets/Sci-Fi.jpg",
    "Fantasia": "../assets/Fantasia.jpg",
    "Ação": "../assets/Ação.jpg",
    "Comédia": "../assets/Comédia.jpg",
    "Terror": "../assets/Terror.jpg",
    "Aventura": "../assets/Aventura.jpg"
};

async function garantirColuna(tabela, coluna, definicao) {
    const [colunas] = await db.query(
        "SHOW COLUMNS FROM ?? LIKE ?;",
        [tabela, coluna]
    );
    if (colunas.length === 0) {
        await db.query(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${definicao};`);
    }
}

async function inicializarBanco() {
    try {
        await garantirColuna("Usuarios", "tipo", "ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario'");
        await garantirColuna("Usuarios", "saldo", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
        await garantirColuna("Usuarios", "foto_perfil", "TEXT NULL");
        await garantirColuna("Generos", "imagem", "TEXT NULL");

        await db.query(`
            CREATE TABLE IF NOT EXISTS Compras (
                id INT PRIMARY KEY AUTO_INCREMENT,
                usuarios_id INT NOT NULL,
                livros_id INT NOT NULL,
                valor_pago DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
                data_compra DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY UQ_Compras_Usuario_Livro (usuarios_id, livros_id),
                CONSTRAINT FK_Compras_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE,
                CONSTRAINT FK_Compras_Livro FOREIGN KEY (livros_id) REFERENCES Livros(id) ON DELETE CASCADE
            );
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS Notificacoes (
                id INT PRIMARY KEY AUTO_INCREMENT,
                usuarios_id INT NOT NULL,
                titulo VARCHAR(200) NOT NULL,
                mensagem TEXT NOT NULL,
                lida TINYINT(1) NOT NULL DEFAULT 0,
                criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT FK_Notificacoes_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            );
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS Solicitacoes_Musicas (
                id INT PRIMARY KEY AUTO_INCREMENT,
                usuarios_id INT NOT NULL,
                titulo VARCHAR(200) NOT NULL,
                nome_arquivo VARCHAR(255) NOT NULL,
                caminho_arquivo TEXT NOT NULL,
                status ENUM('pendente', 'aprovada', 'recusada') NOT NULL DEFAULT 'pendente',
                criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT FK_SolicitacoesMusicas_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            );
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS Solicitacoes_Generos (
                id INT PRIMARY KEY AUTO_INCREMENT,
                usuarios_id INT NOT NULL,
                nome_genero VARCHAR(80) NOT NULL,
                status ENUM('pendente', 'aprovada', 'recusada') NOT NULL DEFAULT 'pendente',
                criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT FK_SolicitacoesGeneros_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            );
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS Mensagens_Suporte (
                id INT PRIMARY KEY AUTO_INCREMENT,
                usuarios_id INT NOT NULL,
                remetente_tipo ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario',
                mensagem TEXT NOT NULL,
                respondido TINYINT(1) NOT NULL DEFAULT 0,
                criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT FK_MensagensSuporte_Usuario FOREIGN KEY (usuarios_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            );
        `);

        const [generosComImagem] = await db.query(
            "SELECT COUNT(*) AS total FROM Generos WHERE imagem IS NOT NULL AND imagem <> '';"
        );
        const totalVisuais = generosComImagem[0] ? Number(generosComImagem[0].total) : 0;

        for (const [nomeGenero, imagemPadrao] of Object.entries(IMAGENS_GENEROS_PADRAO)) {
            const [existentes] = await db.query(
                "SELECT id, imagem FROM Generos WHERE LOWER(nome) = LOWER(?) LIMIT 1;",
                [nomeGenero]
            );
            if (existentes.length === 0 && totalVisuais === 0) {
                await db.query(
                    "INSERT INTO Generos (nome, imagem) VALUES (?, ?);",
                    [nomeGenero, imagemPadrao]
                );
            } else if (existentes.length > 0 && !existentes[0].imagem) {
                await db.query(
                    "UPDATE Generos SET imagem = ? WHERE id = ?;",
                    [imagemPadrao, existentes[0].id]
                );
            }
        }

        const [adminExistente] = await db.query(
            "SELECT id, tipo FROM Usuarios WHERE email = ? LIMIT 1;",
            ["fodase@gmail.com"]
        );

        if (adminExistente.length === 0) {
            const { salt, hash } = await gerarHashSenha("fodase");
            const { iv, tag, valorCriptografado } = criptografar("00011122233");

            let telefoneAdmin = 11900000000;
            const [telEmUso] = await db.query(
                "SELECT id FROM Usuarios WHERE telefone = ? LIMIT 1;",
                [telefoneAdmin]
            );
            if (telEmUso.length > 0) {
                telefoneAdmin = 11900000099;
            }

            await db.query(
                `INSERT INTO Usuarios (
                    nome_completo, cpf, cpf_iv, cpf_tag, email, telefone,
                    data_nascimento, senha_hash, senha_salt, tipo, saldo
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', 0.00);`,
                [
                    "Administrador Foda-se",
                    valorCriptografado,
                    iv,
                    tag,
                    "fodase@gmail.com",
                    telefoneAdmin,
                    "1990-01-01",
                    hash,
                    salt
                ]
            );
        } else if (adminExistente[0].tipo !== "admin") {
            await db.query(
                "UPDATE Usuarios SET tipo = 'admin' WHERE id = ?;",
                [adminExistente[0].id]
            );
        }
    } catch (erro) {
        console.error("Aviso ao inicializar esquema do banco:", erro.message || erro.code);
    }
}

module.exports = {
    inicializarBanco
};
