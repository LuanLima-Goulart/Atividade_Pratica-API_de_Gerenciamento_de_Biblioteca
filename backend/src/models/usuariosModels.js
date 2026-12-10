const db = require("../config/db");

async function buscarTodos() {
    const sql = `
        SELECT
            u.id,
            u.nome_completo,
            u.cpf,
            u.cpf_iv,
            u.cpf_tag,
            u.email,
            u.telefone,
            u.data_nascimento,
            u.tipo,
            u.saldo,
            u.foto_perfil,
            COUNT(l.id) AS total_livros
        FROM Usuarios u
        LEFT JOIN Livros l ON l.criado_por = u.id
        GROUP BY
            u.id, u.nome_completo, u.cpf, u.cpf_iv, u.cpf_tag,
            u.email, u.telefone, u.data_nascimento, u.tipo, u.saldo, u.foto_perfil
        ORDER BY u.id ASC;
    `;
    const [resultado] = await db.execute(sql);

    return resultado;
}

async function buscarPorId(id) {
    const sql = `SELECT * FROM Usuarios WHERE id = ?;`;
    const [resultado] = await db.execute(sql, [id]);

    return resultado[0] || null;
}

async function buscarPorEmail(email) {
    const sql = `SELECT * FROM Usuarios WHERE email = ?;`;
    const [resultado] = await db.execute(sql, [email]);

    return resultado[0] || null;
}

async function buscarPorTelefone(telefone) {
    const sql = `SELECT * FROM Usuarios WHERE telefone = ?;`;
    const [resultado] = await db.execute(sql, [telefone]);

    return resultado[0] || null;
}

async function criar({
    cpf,
    cpfIv,
    cpf_iv,
    cpfTag,
    cpf_tag,
    nome_completo,
    nomeCompleto,
    data_nascimento,
    dataAniversario,
    email,
    telefone,
    senha_hash,
    senhaHash,
    senha_salt,
    senhaSalt
}) {
    const nome = (nome_completo !== undefined ? nome_completo : nomeCompleto) ?? null;
    const dataNasc = (data_nascimento !== undefined ? data_nascimento : dataAniversario) ?? null;
    const iv = (cpf_iv !== undefined ? cpf_iv : cpfIv) ?? null;
    const tag = (cpf_tag !== undefined ? cpf_tag : cpfTag) ?? null;
    const hash = (senha_hash !== undefined ? senha_hash : senhaHash) ?? null;
    const salt = (senha_salt !== undefined ? senha_salt : senhaSalt) ?? null;
    const tel = telefone ?? null;
    const mail = email ?? null;
    const userCpf = cpf ?? null;

    const sql = `
        INSERT INTO Usuarios (cpf, cpf_iv, cpf_tag, nome_completo, data_nascimento, email, telefone, senha_hash, senha_salt, tipo, saldo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'usuario', 0.00);
    `;
    const [resultado] = await db.execute(sql, [
        userCpf, iv, tag, nome, dataNasc, mail, tel, hash, salt
    ]);

    return {
        id: resultado.insertId,
        nome_completo: nome,
        email: mail,
        telefone: tel,
        data_nascimento: dataNasc,
        tipo: "usuario",
        saldo: 0,
        foto_perfil: null
    };
}

async function editar(id, dados) {
    const mapaColunas = {
        cpf: "cpf",
        cpfIv: "cpf_iv",
        cpf_iv: "cpf_iv",
        cpfTag: "cpf_tag",
        cpf_tag: "cpf_tag",
        nome_completo: "nome_completo",
        nomeCompleto: "nome_completo",
        nome_completp: "nome_completo",
        data_nascimento: "data_nascimento",
        dataNascimento: "data_nascimento",
        data_aniversario: "data_nascimento",
        dataAniversario: "data_nascimento",
        email: "email",
        telefone: "telefone",
        senha_hash: "senha_hash",
        senhaHash: "senha_hash",
        senha_salt: "senha_salt",
        senhaSalt: "senha_salt",
        foto_perfil: "foto_perfil",
        fotoPerfil: "foto_perfil"
    };

    const chaves = Object.keys(dados);

    if (chaves.length === 0 || chaves.some(chave => !mapaColunas[chave])) {
        throw new Error("Variáveis de atualização inválidas");
    }

    const colunasAtualizar = {};
    for (const chave of chaves) {
        const colunaReal = mapaColunas[chave];
        colunasAtualizar[colunaReal] = dados[chave] ?? null;
    }

    const colunas = Object.keys(colunasAtualizar);
    const atribuicoes = colunas.map(coluna => `${coluna} = ?`).join(", ");
    const valores = colunas.map(coluna => colunasAtualizar[coluna]);

    const sql = `
        UPDATE Usuarios
        SET ${atribuicoes}
        WHERE id = ?;
    `;
    const [resultado] = await db.execute(sql, [...valores, id]);

    return resultado;
}

async function adicionarSaldo(id, valor) {
    await db.execute(
        "UPDATE Usuarios SET saldo = saldo + ? WHERE id = ?;",
        [valor, id]
    );
    const [linhas] = await db.execute(
        "SELECT saldo FROM Usuarios WHERE id = ?;",
        [id]
    );
    return linhas[0] ? Number(linhas[0].saldo) : 0;
}

async function excluir(id) {
    const sql = `DELETE FROM Usuarios WHERE id = ?;`;
    const [resultado] = await db.execute(sql, [id]);

    return resultado.affectedRows;
}

module.exports = {
    buscarTodos,
    buscarPorId,
    buscarId: buscarPorId,
    buscarPorEmail,
    buscarPorTelefone,
    criar,
    editar,
    atualizar: editar,
    adicionarSaldo,
    excluir,
    deletar: excluir
};
