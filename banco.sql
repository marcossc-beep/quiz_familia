CREATE TABLE formularios (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE questoes (
    id SERIAL PRIMARY KEY,
    formulario_id INTEGER REFERENCES formularios(id) ON DELETE CASCADE,
    enunciado TEXT NOT NULL,
    tipo VARCHAR(50) NOT NULL
);

CREATE TABLE resultados (
    id SERIAL PRIMARY KEY,
    formulario_id INTEGER REFERENCES formularios(id) ON DELETE CASCADE,
    usuario_identificador VARCHAR(255),
    respostas JSONB NOT NULL,
    respondido_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);