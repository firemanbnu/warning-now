// WARNING NOW · função de servidor "api" (Neon Functions, Node.js 24)
// Sem dependências: banco por HTTP, assinatura S3 e validação de JWT com node:crypto.
import crypto from 'node:crypto';

const env = process.env;

const ALLOWED_ORIGINS = [/^https:\/\/[a-z0-9.-]+\.(vercel|netlify)\.app$/, /^https:\/\/[a-z0-9.-]+$/, /^http:\/\/localhost(:\d+)?$/];
function corsHeaders(origin) {
  const ok = origin && ALLOWED_ORIGINS.some((re) => re.test(origin));
  return {
    'Access-Control-Allow-Origin': ok ? origin : '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-User-Jwt',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// ---------- banco (SQL por HTTP da Neon) ----------
async function sql(query, params = []) {
  const url = new URL(env.DATABASE_URL);
  const res = await fetch(`https://${url.hostname}/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Neon-Connection-String': env.DATABASE_URL,
      'Neon-Raw-Text-Output': 'true',
      'Neon-Array-Mode': 'false',
    },
    body: JSON.stringify({ query, params }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Mensagens de "raise exception" das regras de negócio vão direto para a tela
    throw new HttpError(400, body.message || 'Erro no banco de dados');
  }
  return body.rows || [];
}

const one = async (q, p) => (await sql(q, p))[0] || null;

// ---------- usuário (JWT do login da Neon) ----------
let jwksCache = { at: 0, keys: [] };

async function jwks() {
  if (Date.now() - jwksCache.at < 10 * 60 * 1000 && jwksCache.keys.length) return jwksCache.keys;
  const res = await fetch(env.NEON_AUTH_JWKS_URL);
  if (!res.ok) throw new HttpError(503, 'Login indisponível no momento');
  jwksCache = { at: Date.now(), keys: (await res.json()).keys || [] };
  return jwksCache.keys;
}

const b64url = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

async function currentUser(req, { required = true } = {}) {
  const token = (req.headers.get('x-user-jwt') || req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) {
    if (required) throw new HttpError(401, 'Faça login para continuar');
    return null;
  }
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) throw new HttpError(401, 'Sessão inválida');
  const header = JSON.parse(b64url(h).toString());
  const payload = JSON.parse(b64url(p).toString());
  let jwk = (await jwks()).find((k) => k.kid === header.kid);
  if (!jwk) { jwksCache.at = 0; jwk = (await jwks()).find((k) => k.kid === header.kid); }
  if (!jwk) throw new HttpError(401, 'Sessão inválida');
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const data = Buffer.from(`${h}.${p}`);
  const sig = b64url(s);
  const alg = header.alg;
  const valid = alg === 'EdDSA'
    ? crypto.verify(null, data, key, sig)
    : crypto.verify(alg.endsWith('512') ? 'sha512' : alg.endsWith('384') ? 'sha384' : 'sha256', data,
        alg.startsWith('ES') ? { key, dsaEncoding: 'ieee-p1363' } : key, sig);
  if (!valid) throw new HttpError(401, 'Sessão inválida');
  if (payload.exp && payload.exp * 1000 < Date.now()) throw new HttpError(401, 'Sessão expirada, entre novamente');

  const email = String(payload.email || '').toLowerCase();
  if (!email) throw new HttpError(401, 'Sessão sem e-mail');
  const admin = await one(
    `select coalesce(exists(select 1 from public.profiles where lower(email) = $1 and role = 'admin'), false) as admin`,
    [email]);
  return { id: payload.sub, email, isAdmin: admin?.admin === 't' || admin?.admin === true || admin?.admin === 'true' };
}


// Senha derivada de operadores (login sem senha): só o servidor sabe calculá-la
function operatorPassword(email) {
  if (!env.OPERATOR_SECRET) throw new HttpError(503, 'Acesso de operador não configurado');
  return 'op-' + crypto.createHmac('sha256', env.OPERATOR_SECRET).update(String(email).toLowerCase()).digest('hex');
}

const requireAdmin = (u) => { if (!u.isAdmin) throw new HttpError(403, 'Apenas administradores'); };

// ---------- arquivos (endereço assinado S3, SigV4) ----------
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();
const sha256hex = (data) => crypto.createHash('sha256').update(data).digest('hex');
const encodeKey = (k) => k.split('/').map(encodeURIComponent).join('/');

function presign(method, bucket, key, expires = 900) {
  const endpoint = new URL(env.AWS_ENDPOINT_URL_S3);
  const region = env.AWS_REGION || 'us-east-1';
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;
  const path = `${endpoint.pathname.replace(/\/$/, '')}/${bucket}/${encodeKey(key)}`;
  const q = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${env.AWS_ACCESS_KEY_ID}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host',
  };
  const query = Object.keys(q).sort().map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(q[k])}`).join('&');
  const canonical = [method, path, query, `host:${endpoint.host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256hex(canonical)].join('\n');
  const kSigning = hmac(hmac(hmac(hmac(`AWS4${env.AWS_SECRET_ACCESS_KEY}`, day), region), 's3'), 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(toSign).digest('hex');
  return `${endpoint.origin}${path}?${query}&X-Amz-Signature=${signature}`;
}


// Garante a regra de CORS do bucket (buckets criados fora do CLI vêm sem ela e o navegador bloqueia o PUT)
let corsOk = false;
async function ensureCors(bucket) {
  if (corsOk) return;
  const endpoint = new URL(env.AWS_ENDPOINT_URL_S3);
  const region = env.AWS_REGION || 'us-east-1';
  const xml = '<CORSConfiguration><CORSRule><AllowedOrigin>*</AllowedOrigin><AllowedMethod>GET</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>';
  const md5 = crypto.createHash('md5').update(xml).digest('base64');
  const payloadHash = sha256hex(xml);
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;
  const path = `${endpoint.pathname.replace(/\/$/, '')}/${bucket}`;
  const signedHeaders = 'content-md5;host;x-amz-content-sha256;x-amz-date';
  const canonical = ['PUT', path, 'cors=', `content-md5:${md5}\nhost:${endpoint.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`, signedHeaders, payloadHash].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256hex(canonical)].join('\n');
  const kSigning = hmac(hmac(hmac(hmac(`AWS4${env.AWS_SECRET_ACCESS_KEY}`, day), region), 's3'), 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(toSign).digest('hex');
  const res = await fetch(`${endpoint.origin}${path}?cors=`, {
    method: 'PUT',
    headers: {
      'Content-MD5': md5,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: `AWS4-HMAC-SHA256 Credential=${env.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body: xml,
  });
  if (!res.ok) throw new Error(`PutBucketCors falhou: ${res.status} ${(await res.text()).slice(0, 300)}`);
  corsOk = true;
}

const publicUrl = (bucket, key) => `${new URL(env.AWS_ENDPOINT_URL_S3).origin}/${bucket}/${encodeKey(key)}`;

// ---------- rotas ----------
// Hora de Brasília (sem horário de verão desde 2019)
function brasiliaNow() {
  const d = new Date(Date.now() - 3 * 3600 * 1000);
  return { h: d.getUTCHours(), m: d.getUTCMinutes() };
}

const routes = {
  // Envio de som (MP3/WAV/OGG...) só pelo administrador: devolve endereço assinado
  async uploadUrl(req, body) {
    const user = await currentUser(req);
    requireAdmin(user);
    const type = String(body.contentType || '');
    if (!/^(audio\/.+|application\/octet-stream|video\/mp4)$/.test(type)) throw new HttpError(400, 'Envie um arquivo de áudio (MP3, WAV, OGG...)');
    if (Number(body.size) > 15 * 1024 * 1024) throw new HttpError(400, 'Arquivo maior que 15 MB');
    const ext = (String(body.filename || '').match(/\.([a-z0-9]{2,5})$/i)?.[1] || 'mp3').toLowerCase();
    const key = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
    try { await ensureCors('sons'); } catch (e) { console.error('cors', e.message); }
    return { upload_url: presign('PUT', 'sons', key), file_url: publicUrl('sons', key), uploaded_by: user.email };
  },

  // Central: entra sem digitar nada. Cada aparelho recebe uma conta própria de operador (sem senha),
  // lembrada no próprio aparelho. Administradores nunca entram por aqui.
  async centralAccess(req, body) {
    let id = String(body.deviceId || '').toLowerCase();
    if (!/^[a-f0-9-]{36}$/.test(id)) id = crypto.randomUUID();
    const email = `central-${id}@central.warning-now.app`;
    const profile = await one('select role from public.profiles where lower(email) = $1', [email]);
    if (profile?.role === 'admin') throw new HttpError(403, 'Esta conta exige senha.');
    if (!profile) {
      const recent = await one(`select count(*)::int as n from public.profiles where email like 'central-%' and created_date > now() - interval '1 minute'`, []);
      if (Number(recent?.n) >= 20) throw new HttpError(429, 'Muitos acessos novos agora. Tente de novo em instantes.');
      const base = String(env.NEON_AUTH_JWKS_URL).replace(/\/\.well-known\/jwks\.json$/, '');
      const res = await fetch(`${base}/sign-up/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: req.headers.get('origin') || 'https://warning-now.vercel.app' },
        body: JSON.stringify({ email, password: operatorPassword(email), name: `Central ${id.slice(0, 4)}` }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok && !/exist/i.test(out.message || '') && !/exist/i.test(out.code || '')) throw new HttpError(400, out.message || 'Não foi possível liberar o acesso');
      await sql('insert into public.profiles (email, full_name) values ($1, $2) on conflict (email) do nothing', [email, `Central ${id.slice(0, 4)}`]);
    }
    return { deviceId: id, email, password: operatorPassword(email) };
  },

  // Operador de central entra só com o e-mail (sem senha). Administradores nunca: exigem senha.
  async operatorKey(req, body) {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) throw new HttpError(400, 'Informe o e-mail');
    const profile = await one('select role from public.profiles where lower(email) = $1', [email]);
    if (!profile) throw new HttpError(404, 'Operador não cadastrado. Peça ao administrador para cadastrar você.');
    if (profile.role === 'admin') throw new HttpError(403, 'Administradores entram com e-mail e senha.');
    return { password: operatorPassword(email) };
  },

  // Cadastro de usuário pelo administrador (cria o login e o perfil comum; permissões são ajustadas na tela)
  async createUser(req, body) {
    const admin = await currentUser(req);
    requireAdmin(admin);
    const email = String(body.email || '').trim().toLowerCase();
    const password = body.operator ? operatorPassword(email) : String(body.password || '');
    const name = String(body.full_name || '').trim() || email.split('@')[0];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'E-mail inválido');
    if (password.length < 8) throw new HttpError(400, 'A senha precisa ter pelo menos 8 caracteres');
    const base = String(env.NEON_AUTH_JWKS_URL).replace(/\/\.well-known\/jwks\.json$/, '');
    const res = await fetch(`${base}/sign-up/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: req.headers.get('origin') || 'https://warning-now.vercel.app' },
      body: JSON.stringify({ email, password, name }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) {
      const exists = /exist/i.test(out.message || '') || /exist/i.test(out.code || '');
      throw new HttpError(400, exists ? 'Já existe um usuário com este e-mail' : (out.message || 'Não foi possível criar o usuário'));
    }
    await sql('insert into public.profiles (email, full_name) values ($1, $2) on conflict (email) do nothing', [email, name]);
    return { success: true, email };
  },

  // Troca de Turno automática (agendada às 06:55 e 18:55, horário de Brasília).
  // Chamada sem login: só age perto dos horários e no máximo uma vez por janela.
  async troca() {
    const { h, m } = brasiliaNow();
    const near = [[6, 55], [18, 55]].some(([hh, mm]) => Math.abs((h * 60 + m) - (hh * 60 + mm)) <= 4);
    if (!near) return { skipped: 'fora do horário' };
    const recent = await one(`select count(*)::int as n from public.comando_remoto where tipo = 'Troca_de_Turno' and enviado_por = 'SISTEMA_AUTOMÁTICO' and created_date > now() - interval '20 minutes'`, []);
    if (Number(recent?.n) > 0) return { skipped: 'já enviado' };
    await sql('select public.trigger_troca_de_turno()', []);
    return { success: true, message: 'Troca de Turno acionada automaticamente' };
  },
};

export default {
  async fetch(req) {
    const origin = req.headers.get('origin');
    const cors = corsHeaders(origin);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const name = new URL(req.url).pathname.replace(/^\/+|\/+$/g, '');
    if (req.method === 'GET' && (name === '' || name === 'health')) return Response.json({ ok: true }, { headers: cors });
    const handler = routes[name];
    if (!handler) return Response.json({ error: 'Rota não encontrada' }, { status: 404, headers: cors });
    try {
      const body = await req.json().catch(() => ({}));
      return Response.json(await handler(req, body), { headers: cors });
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error(name, e);
      return Response.json({ error: e.message || 'Erro interno' }, { status, headers: cors });
    }
  },
};
