/**
 * عرش الحصون — Cloudflare Worker API & WebSocket Router
 * المسارات:
 *   GET  /api/health
 *   POST /api/auth/guest
 *   POST /api/auth/email/request-otp
 *   POST /api/auth/email/verify-otp
 *   POST /api/auth/oauth/huawei          (Hook جاهز لربط Huawei ID)
 *   POST /api/auth/oauth/google          (Hook جاهز لربط Google OAuth)
 *   GET  /api/world/snapshot
 *   POST /api/action/upgrade
 *   POST /api/action/tax
 *   POST /api/action/attack              (هجوم أو استكشاف)
 *   POST /api/action/scout
 *   POST /api/action/gear-upgrade
 *   GET  /api/guilds
 *   POST /api/guilds/create
 *   POST /api/guilds/join
 *   POST /api/guilds/leave
 *   GET  /api/leaderboard
 *   GET  /api/chat/history?scope=global|guild&guildId=...
 *   POST /api/chat/send
 *   POST /api/chat/block
 *   POST /api/chat/report
 *   GET  /ws?channel=world|chat&scope=global|guild
 */

import { WORLD_CONFIG, SEASON_DURATION_MS } from './rules.js';
export { WorldDurableObject } from './world-do.js';
export { ChatDurableObject } from './chat-do.js';

const encoder = new TextEncoder();

function base64UrlEncode(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(b64) {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
  const bin = atob(norm + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function signSessionToken(payload, secret) {
  const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const unsigned = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(unsigned));
  return `${unsigned}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifySessionToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const ok = await crypto.subtle.verify('HMAC', key, base64UrlDecode(parts[2]), encoder.encode(unsigned));
  if (!ok) return null;
  const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[1])));
  if (!payload || !payload.sub || (payload.exp && Date.now() >= payload.exp * 1000)) return null;
  return payload;
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const allowOrigin = allowed.includes(origin) ? origin : (allowed[0] || '*');
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonWithCors(data, status, cors) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
  });
}

function getWorldStub(env) {
  const id = env.WORLD_DO.idFromName('global-world-v1');
  return env.WORLD_DO.get(id);
}

function getChatStub(env) {
  const id = env.CHAT_DO.idFromName('global-chat-v1');
  return env.CHAT_DO.get(id);
}

function getSessionSecret(env) {
  // في الإنتاج يجب تعريف SESSION_SECRET عبر: wrangler secret put SESSION_SECRET
  return env.SESSION_SECRET || 'DEV_ONLY_EPHEMERAL_CHANGE_IN_PRODUCTION';
}

function extractBearer(request, url) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return url.searchParams.get('token') || '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // 1) فحص الجاهزية
    if (url.pathname === '/api/health') {
      return jsonWithCors({
        ok: true,
        service: 'arsh-al-husooun-online',
        worldSeed: WORLD_CONFIG.WORLD_SEED,
        totalCastles: WORLD_CONFIG.TOTAL_CASTLES,
        totalBridges: WORLD_CONFIG.TOTAL_BRIDGES,
        totalTrees: WORLD_CONFIG.TOTAL_TREES,
        seasonDurationDays: SEASON_DURATION_MS / 86400000,
        environment: env.ENVIRONMENT || 'development',
        ts: Date.now(),
      }, 200, cors);
    }

    // 2) المصادقة والحسابات (ضيف / Email OTP / Huawei ID / Google OAuth)
    if (request.method === 'POST' && url.pathname === '/api/auth/guest') {
      const body = await request.json().catch(() => ({}));
      const userId = `u_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const displayName = String(body.displayName || `مملكة ${userId.slice(-4)}`).trim().slice(0, 28);
      const token = await signSessionToken(
        { sub: userId, name: displayName, provider: 'guest', exp: Math.floor(Date.now() / 1000) + 30 * 86400 },
        getSessionSecret(env)
      );
      if (env.WORLD_DO) {
        await getWorldStub(env).fetch(new Request('https://world/ensure-player', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, displayName }),
        }));
      }
      return jsonWithCors({ ok: true, userId, displayName, provider: 'guest', token }, 200, cors);
    }

    if (request.method === 'POST' && url.pathname === '/api/auth/email/request-otp') {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      if (!email.includes('@')) return jsonWithCors({ ok: false, error: 'البريد الإلكتروني غير صالح.' }, 400, cors);
      // نقطة ربط مزوّد البريد (Resend / Brevo / Postmark) في بيئة الإنتاج باستخدام OTP_PROVIDER_API_KEY
      return jsonWithCors({
        ok: true,
        email,
        devMode: env.ALLOW_DEV_OTP === 'true',
        message: 'تم تجهيز رمز التحقق (يتطلب ربط مزود بريد فعلي في الإنتاج).',
      }, 200, cors);
    }

    if (request.method === 'POST' && url.pathname === '/api/auth/email/verify-otp') {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      if (!email.includes('@') || code.length !== 6) {
        return jsonWithCors({ ok: false, error: 'الرمز أو البريد غير صالح.' }, 400, cors);
      }
      if (env.ALLOW_DEV_OTP !== 'true') {
        return jsonWithCors({ ok: false, error: 'التحقق الفعلي يتطلب تفعيل OTP في بيئة الإنتاج.' }, 501, cors);
      }
      const userId = `em_${email.replace(/[^a-z0-9]/g, '').slice(0, 14)}`;
      const displayName = String(body.displayName || email.split('@')[0]).slice(0, 28);
      const token = await signSessionToken(
        { sub: userId, name: displayName, provider: 'email_otp', email, exp: Math.floor(Date.now() / 1000) + 30 * 86400 },
        getSessionSecret(env)
      );
      return jsonWithCors({ ok: true, userId, displayName, provider: 'email_otp', token }, 200, cors);
    }

    if (request.method === 'POST' && (url.pathname === '/api/auth/oauth/huawei' || url.pathname === '/api/auth/oauth/google')) {
      const provider = url.pathname.endsWith('/huawei') ? 'huawei' : 'google';
      return jsonWithCors({
        ok: false,
        provider,
        status: 'hook_ready',
        error: `نقطة التحقق من ${provider} جاهزة للربط بعد إضافة الأسرار (HUAWEI_OAUTH_SECRET / GOOGLE_OAUTH_CLIENT_SECRET).`,
      }, 501, cors);
    }

    // 3) التحقق من الجلسة لجميع المسارات المحمية
    const token = extractBearer(request, url);
    const session = await verifySessionToken(token, getSessionSecret(env));
    if (!session) {
      return jsonWithCors({ ok: false, error: 'جلسة غير صالحة أو منتهية.' }, 401, cors);
    }

    const userId = session.sub;
    const displayName = session.name || 'مملكة';
    const worldStub = getWorldStub(env);
    const chatStub = getChatStub(env);

    // WebSocket Upgrade (/ws?channel=world|chat&scope=global|guild)
    if (url.pathname === '/ws' && request.headers.get('Upgrade') === 'websocket') {
      const channel = url.searchParams.get('channel') || 'world';
      const guildRes = await worldStub.fetch(new Request(`https://world/guild/me?userId=${encodeURIComponent(userId)}`));
      const guildData = await guildRes.json().catch(() => ({ guild: null }));
      const g = guildData.guild || null;

      const fwdHeaders = new Headers(request.headers);
      fwdHeaders.set('x-user-id', userId);
      fwdHeaders.set('x-user-name', encodeURIComponent(displayName));
      if (g) {
        fwdHeaders.set('x-guild-id', g.id);
        fwdHeaders.set('x-guild-tag', encodeURIComponent(g.tag));
      }
      const targetStub = channel === 'chat' ? chatStub : worldStub;
      return targetStub.fetch(new Request(request.url, { headers: fwdHeaders }));
    }

    // 4) العالم والأفعال الموثوقة
    if (request.method === 'GET' && url.pathname === '/api/world/snapshot') {
      const res = await worldStub.fetch(new Request(`https://world/snapshot?userId=${encodeURIComponent(userId)}`));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    if (request.method === 'POST' && url.pathname === '/api/action/upgrade') {
      const body = await request.json();
      const res = await worldStub.fetch(new Request('https://world/action/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, castleId: body.castleId }),
      }));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    if (request.method === 'POST' && url.pathname === '/api/action/tax') {
      const res = await worldStub.fetch(new Request('https://world/action/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      }));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    if (request.method === 'POST' && (url.pathname === '/api/action/attack' || url.pathname === '/api/action/scout')) {
      const body = await request.json();
      const res = await worldStub.fetch(new Request('https://world/action/march', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...body,
          userId,
          isScout: url.pathname.endsWith('/scout') ? true : Boolean(body.isScout),
        }),
      }));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    if (request.method === 'POST' && url.pathname === '/api/action/gear-upgrade') {
      const body = await request.json();
      const res = await worldStub.fetch(new Request('https://world/action/gear-upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, gearId: body.gearId }),
      }));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    // 5) النقابات ولوحة الصدارة
    if (request.method === 'GET' && url.pathname === '/api/leaderboard') {
      const res = await worldStub.fetch(new Request('https://world/leaderboard'));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    if (request.method === 'GET' && url.pathname === '/api/guilds') {
      const res = await worldStub.fetch(new Request('https://world/leaderboard'));
      const data = await res.json();
      return jsonWithCors({ ok: true, guilds: data.guilds || [] }, 200, cors);
    }

    if (request.method === 'POST' && url.pathname.startsWith('/api/guilds/')) {
      const sub = url.pathname.replace('/api/guilds/', '');
      if (!['create', 'join', 'leave'].includes(sub)) {
        return jsonWithCors({ ok: false, error: 'مسار نقابة غير صالح.' }, 404, cors);
      }
      const body = await request.json().catch(() => ({}));
      const res = await worldStub.fetch(new Request(`https://world/guild/${sub}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, userId }),
      }));
      return jsonWithCors(await res.json(), res.status, cors);
    }

    // 6) الدردشة الفورية (العالمية والنقابة)
    if (url.pathname.startsWith('/api/chat/')) {
      const gRes = await worldStub.fetch(new Request(`https://world/guild/me?userId=${encodeURIComponent(userId)}`));
      const gData = await gRes.json().catch(() => ({ guild: null }));
      const g = gData.guild || null;
      const actor = { userId, displayName, guildId: g?.id || null, guildTag: g?.tag || '' };

      if (request.method === 'GET' && url.pathname === '/api/chat/history') {
        const res = await chatStub.fetch(new Request('https://chat/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            viewer: actor,
            query: {
              scope: url.searchParams.get('scope') === 'guild' ? 'guild' : 'global',
              guildId: url.searchParams.get('guildId') || g?.id || null,
              limit: Number(url.searchParams.get('limit') || 50),
            },
          }),
        }));
        return jsonWithCors(await res.json(), res.status, cors);
      }

      if (request.method === 'POST' && url.pathname === '/api/chat/send') {
        const body = await request.json();
        const res = await chatStub.fetch(new Request('https://chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender: actor, payload: body }),
        }));
        return jsonWithCors(await res.json(), res.status, cors);
      }

      if (request.method === 'POST' && url.pathname === '/api/chat/block') {
        const body = await request.json();
        const res = await chatStub.fetch(new Request('https://chat/block', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            blockerUserId: userId,
            blockedUserId: body.targetUserId,
            unblock: Boolean(body.unblock),
          }),
        }));
        return jsonWithCors(await res.json(), res.status, cors);
      }

      if (request.method === 'POST' && url.pathname === '/api/chat/report') {
        const body = await request.json();
        const res = await chatStub.fetch(new Request('https://chat/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...body, reporterUserId: userId }),
        }));
        return jsonWithCors(await res.json(), res.status, cors);
      }
    }

    return jsonWithCors({ ok: false, error: 'المسار غير موجود.' }, 404, cors);
  },
};
