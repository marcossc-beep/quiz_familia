import Fastify from 'fastify';
import cors from '@fastify/cors';
import pg from 'pg';

const fastify = Fastify();
const { Pool } = pg;

const pool = new Pool({
    connectionString: 'postgres://postgres:senai@localhost:5432/familia'
});

await fastify.register(cors, {
    origin: '*'
});

fastify.get('/formularios', async (request, reply) => {
    const result = await pool.query('SELECT * FROM formulario');
    return result.rows;
});

fastify.get('/formularios/:id/questoes', async (request, reply) => {
    const { id } = request.params;
    const result = await pool.query(
        'SELECT id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, peso FROM questoes WHERE formulario_id = $1',
        [id]
    );
    return result.rows;
});

fastify.post('/resultados', async (request, reply) => {
    const { formulario_id, nome_usuario, respostas } = request.body;

    // 1. Verificação de existência (Garante integridade antes do crash)
    const formularioExiste = await pool.query(
        'SELECT id FROM formulario WHERE id = $1', 
        [formulario_id]
    );

    if (formularioExiste.rows.length === 0) {
        return reply.status(404).send({ 
            error: 'Não encontrado', 
            message: 'O formulário informado não existe.' 
        });
    }

    const questoesQuery = await pool.query(
        'SELECT id, resposta_correta, peso FROM questoes WHERE formulario_id = $1',
        [formulario_id]
    );

    const questoesData = questoesQuery.rows;
    let notaFinal = 0;

    for (const questao of questoesData) {
        const respostaUsuario = respostas.find(r => r.questao_id === questao.id);
        if (respostaUsuario && respostaUsuario.opcao === questao.resposta_correta) {
            notaFinal += Number(questao.peso);
        }
    }

    try {
        await pool.query(
            'INSERT INTO resultados (formulario_id, nome_usuario, pontuacao) VALUES ($1, $2, $3)',
            [formulario_id, nome_usuario, notaFinal]
        );

        return { nome: nome_usuario, nota: notaFinal };
    } catch (err) {
        // Trata erros inesperados do banco
        fastify.log.error(err);
        return reply.status(500).send({ error: 'Erro ao salvar resultado' });
    }
});

fastify.post('/formularios', async (request, reply) => {
    const { titulo, descricao } = request.body;
    const result = await pool.query(
        'INSERT INTO formulario (titulo, descricao) VALUES ($1, $2) RETURNING id',
        [titulo, descricao]
    );
    return result.rows[0];
});

fastify.post('/questoes', async (request, reply) => {
    const { formulario_id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, resposta_correta, peso } = request.body;
    const result = await pool.query(
        'INSERT INTO questoes (formulario_id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, resposta_correta, peso) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
        [formulario_id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, resposta_correta, peso]
    );
    return result.rows[0];
});

fastify.get('/rankings/:formulario_id', async (request, reply) => {
    const { formulario_id } = request.params;
    const result = await pool.query(
        'SELECT nome_usuario, pontuacao FROM resultados WHERE formulario_id = $1 ORDER BY pontuacao DESC LIMIT 10',
        [formulario_id]
    );
    return result.rows;
});

const start = async () => {
    try {
        await fastify.listen({ port: 3000 });
        console.log('Server running at http://localhost:3000');
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

start();