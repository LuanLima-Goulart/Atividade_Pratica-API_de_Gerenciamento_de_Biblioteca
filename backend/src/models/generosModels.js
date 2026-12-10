const db = require("../config/db");

const buscarTodos = async () => {
    const [generos] = await db.query(
        "SELECT id, nome, imagem FROM Generos ORDER BY id ASC;"
    );

    return generos;
};

const buscarId = async (id) => {
    const [genero] = await db.query(
        "SELECT id, nome, imagem FROM Generos WHERE id = ?;",
        [id]
    );

    return genero[0];
};

const buscarPorNome = async (nome) => {
    const [genero] = await db.query(
        "SELECT id, nome, imagem FROM Generos WHERE LOWER(nome) = LOWER(?) LIMIT 1;",
        [nome]
    );

    return genero[0] || null;
};

const criar = async (nome, imagem = null) => {
    const [resultado] = await db.query(
        "INSERT INTO Generos (nome, imagem) VALUES (?, ?);",
        [nome, imagem]
    );

    return {
        id: resultado.insertId,
        nome,
        imagem
    };
};

const editar = async (id, nome, imagem) => {
    if (imagem !== undefined) {
        await db.query(
            "UPDATE Generos SET nome = ?, imagem = ? WHERE id = ?;",
            [nome, imagem, id]
        );
    } else {
        await db.query(
            "UPDATE Generos SET nome = ? WHERE id = ?;",
            [nome, id]
        );
    }

    return await buscarId(id);
};

const deletar = async (id) => {
    const [resultado] = await db.query(
        "DELETE FROM Generos WHERE id = ?;",
        [id]
    );

    return resultado.affectedRows;
};

module.exports = {
    buscarTodos,
    buscarId,
    buscarPorNome,
    criar,
    editar,
    deletar
};
