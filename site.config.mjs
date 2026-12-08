// Escolhe o corretor pelo env CORRETOR (anderson | rafa). Cada site é um projeto
// na Vercel com o mesmo repositório e um CORRETOR diferente.
import anderson from './corretores/anderson.mjs';
import rafa from './corretores/rafa.mjs';

const TODOS = { anderson, rafa };
const id = process.env.CORRETOR || 'anderson';
if (!TODOS[id]) throw new Error(`CORRETOR desconhecido: ${id}`);

export const CORRETOR = TODOS[id];

// SITE_URL (domínio final, sem barra no fim) gera canonical e og:image absolutos.
export const BASE_URL = (process.env.SITE_URL || CORRETOR.urlPadrao).replace(/\/$/, '');

// Só indexa quando INDEXAR=1 no ambiente (depois da aprovação do cliente).
export const INDEXAR = process.env.INDEXAR === '1';
