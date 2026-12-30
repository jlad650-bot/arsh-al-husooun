/**
 * عرش الحصون — ChatDurableObject
 * غرف دردشة فورية (غرفة عالمية global + غرفة مستقلة لكل نقابة guild:<id>)
 * تتضمن:
 *   - عزل صارم بين غرف النقابات والغرفة العالمية
 *   - حد إرسال لكل مستخدم (Rate Limit) لمنع الإغراق
 *   - فلتر سبام/ألفاظ مسيئة أساسي (قابل للتوسعة)
 *   - كتم إداري (Mute) + حظر شخصي (Block) + إبلاغ (Report)
 *   - سجل رسائل محدود الذاكرة لكل غرفة (Bounded Ring Buffer) مع دعم D1 للأرشفة
 */

export const CHAT_LIMITS = Object.freeze({
  MAX_MESSAGE_LENGTH: 280,
  ROOM_BUFFER_SIZE: 120,
  RATE_WINDOW_MS: 10_000,
  RATE_MAX_MESSAGES: 5,
  MIN_INTERVAL_MS: 1_200,
  DUPLICATE_WINDOW_MS: 15_000,
});

// قائمة أساسيات مبدئية قابلة للتحديث عبر إعدادات الإشراف دون إعادة نشر الكود
const DEFAULT_BLOCKED_TERMS = [
  'احتيال',
  'تهكير',
  'سبام',
  'كازينو',
  'شحن مجاني',
  'free gems',
  'hack',
  'cheat',
  'scam',
];

function sanitizeText(raw) {
  return String(raw || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasExcessiveRepetition(text) {
  return /(.)\1{7,}/u.test(text);
}

function looksLikeSpamLink(text) {
  const urlCount = (text.match(/https?:\/\/|www\.|t\.me\/|discord\.gg\//gi) || []).length;
  return urlCount >= 1;
}

export class ChatDurableObject {
  constructor(state, env = {}) {
    this.state = state;
    this.env = env;
    this.storage = state?.storage || null;
    this.db = env?.DB || null;

    // خرائط الحالة الفورية داخل الذاكرة
    this.rooms = new Map();       // roomKey -> Array<message>
    this.sockets = new Map();     // ws -> { userId, displayName, guildId, guildTag, roomKey }
    this.rateState = new Map();   // userId -> { timestamps: number[], lastText: string, lastTextAt: number }
    this.mutedUsers = new Map();  // userId -> expiresAtMs
    this.blocks = new Map();      // blockerUserId -> Set<blockedUserId>
    this.reports = [];            // آخر البلاغات للبيئة المحلية / الاحتياط
    this.blockedTerms = new Set(DEFAULT_BLOCKED_TERMS.map((t) => t.toLowerCase()));
  }

  _roomKeyFor(scope, guildId) {
    if (scope === 'guild') {
      const cleanId = String(guildId || '').trim();
      if (!cleanId) return null;
      return `guild:${cleanId}`;
    }
    return 'global';
  }

  _getRoomBuffer(roomKey) {
    let buf = this.rooms.get(roomKey);
    if (!buf) {
      buf = [];
      this.rooms.set(roomKey, buf);
    }
    return buf;
  }

  _filterContent(text) {
    const clean = sanitizeText(text);
    if (!clean) return { ok: false, error: 'الرسالة فارغة.' };
    if (clean.length > CHAT_LIMITS.MAX_MESSAGE_LENGTH) {
      return { ok: false, error: `الحد الأقصى للرسالة ${CHAT_LIMITS.MAX_MESSAGE_LENGTH} حرفاً.` };
    }
    if (hasExcessiveRepetition(clean)) {
      return { ok: false, error: 'تم رفض الرسالة بسبب تكرار مفرط للأحرف.' };
    }
    if (looksLikeSpamLink(clean)) {
      return { ok: false, error: 'الروابط الخارجية ممنوعة في الدردشة لحماية اللاعبين.' };
    }
    const lower = clean.toLowerCase();
    for (const term of this.blockedTerms) {
      if (lower.includes(term)) {
        return { ok: false, error: 'الرسالة تحتوي على عبارة غير مسموح بها.' };
      }
    }
    return { ok: true, text: clean };
  }

  _checkRateLimit(userId, text, nowMs) {
    let rs = this.rateState.get(userId);
    if (!rs) {
      rs = { timestamps: [], lastText: '', lastTextAt: 0 };
      this.rateState.set(userId, rs);
    }
    rs.timestamps = rs.timestamps.filter((ts) => nowMs - ts < CHAT_LIMITS.RATE_WINDOW_MS);

    const lastTs = rs.timestamps[rs.timestamps.length - 1] || 0;
    if (nowMs - lastTs < CHAT_LIMITS.MIN_INTERVAL_MS) {
      return { ok: false, error: 'الرجاء الانتظار قليلاً قبل إرسال رسالة أخرى.', code: 'RATE_LIMIT_INTERVAL' };
    }
    if (rs.timestamps.length >= CHAT_LIMITS.RATE_MAX_MESSAGES) {
      return { ok: false, error: 'تجاوزت الحد المسموح (5 رسائل كل 10 ثوانٍ).', code: 'RATE_LIMIT_WINDOW' };
    }
    if (rs.lastText === text && nowMs - rs.lastTextAt < CHAT_LIMITS.DUPLICATE_WINDOW_MS) {
      return { ok: false, error: 'لا يُسمح بتكرار نفس الرسالة خلال فترة قصيرة.', code: 'SPAM_DUPLICATE' };
    }

    rs.timestamps.push(nowMs);
    rs.lastText = text;
    rs.lastTextAt = nowMs;
    return { ok: true };
  }

  isMuted(userId, nowMs = Date.now()) {
    const until = this.mutedUsers.get(userId) || 0;
    if (until > nowMs) return { muted: true, until };
    if (until) this.mutedUsers.delete(userId);
    return { muted: false, until: 0 };
  }

  muteUser(userId, durationMs, nowMs = Date.now()) {
    const until = nowMs + Math.max(0, Number(durationMs) || 0);
    this.mutedUsers.set(userId, until);
    return { ok: true, userId, mutedUntil: until };
  }

  unmuteUser(userId) {
    this.mutedUsers.delete(userId);
    return { ok: true, userId };
  }

  blockUser(blockerUserId, blockedUserId) {
    if (!blockerUserId || !blockedUserId || blockerUserId === blockedUserId) {
      return { ok: false, error: 'لا يمكن تنفيذ هذا الحظر.' };
    }
    let set = this.blocks.get(blockerUserId);
    if (!set) {
      set = new Set();
      this.blocks.set(blockerUserId, set);
    }
    set.add(blockedUserId);
    return { ok: true, blockedUserId };
  }

  unblockUser(blockerUserId, blockedUserId) {
    const set = this.blocks.get(blockerUserId);
    if (set) set.delete(blockedUserId);
    return { ok: true, blockedUserId };
  }

  isBlocked(viewerUserId, senderUserId) {
    const set = this.blocks.get(viewerUserId);
    return Boolean(set && set.has(senderUserId));
  }

  async reportMessage({ reporterUserId, targetUserId, messageId, roomKey, reason, details = '' }, nowMs = Date.now()) {
    const report = {
      id: `rep_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
      reporterUserId,
      targetUserId: targetUserId || null,
      messageId: messageId || null,
      roomKey: roomKey || 'global',
      reason: ['spam', 'abuse', 'cheat', 'name', 'other'].includes(reason) ? reason : 'other',
      details: sanitizeText(details).slice(0, 240),
      status: 'open',
      createdAt: nowMs,
    };
    this.reports.push(report);
    if (this.reports.length > 500) this.reports.shift();

    if (this.db) {
      try {
        await this.db.prepare(
          `INSERT INTO moderation_reports (id, reporter_user_id, target_user_id, message_id, room_key, reason, details, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
        ).bind(
          report.id, report.reporterUserId, report.targetUserId, report.messageId,
          report.roomKey, report.reason, report.details, report.createdAt
        ).run();
      } catch (_) {
        // غير معطل في حال عدم تهيئة الجدول بعد
      }
    }
    return { ok: true, report };
  }

  async sendMessage(sender, payload, nowMs = Date.now()) {
    const { scope = 'global', guildId = null, text = '' } = payload || {};
    if (!sender || !sender.userId) {
      return { ok: false, error: 'يجب تسجيل الدخول قبل إرسال الرسائل.', code: 'UNAUTHORIZED' };
    }

    // التحقق من عزل غرفة النقابة: لا يمكن لغير العضو الكتابة في نقابة أخرى
    if (scope === 'guild') {
      if (!sender.guildId || !guildId || sender.guildId !== guildId) {
        return { ok: false, error: 'غير مصرح لك بالوصول إلى دردشة هذه النقابة.', code: 'FORBIDDEN_ROOM' };
      }
    }

    const roomKey = this._roomKeyFor(scope, scope === 'guild' ? sender.guildId : null);
    if (!roomKey) return { ok: false, error: 'غرفة دردشة غير صالحة.', code: 'INVALID_ROOM' };

    const mute = this.isMuted(sender.userId, nowMs);
    if (mute.muted) {
      return { ok: false, error: 'حسابك مكتوم مؤقتاً في الدردشة.', code: 'MUTED', mutedUntil: mute.until };
    }

    const filtered = this._filterContent(text);
    if (!filtered.ok) {
      return { ok: false, error: filtered.error, code: 'FILTERED' };
    }

    const rl = this._checkRateLimit(sender.userId, filtered.text, nowMs);
    if (!rl.ok) return rl;

    const msg = {
      id: `msg_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
      roomKey,
      scope,
      senderUserId: sender.userId,
      senderName: sanitizeText(sender.displayName || 'مملكة').slice(0, 28),
      senderGuildTag: sanitizeText(sender.guildTag || '').slice(0, 4),
      body: filtered.text,
      createdAt: nowMs,
    };

    const buf = this._getRoomBuffer(roomKey);
    buf.push(msg);
    if (buf.length > CHAT_LIMITS.ROOM_BUFFER_SIZE) {
      buf.splice(0, buf.length - CHAT_LIMITS.ROOM_BUFFER_SIZE);
    }

    // أرشفة اختيارية في D1 عند النشر
    if (this.db) {
      try {
        await this.db.prepare(
          `INSERT INTO chat_messages (id, room_key, sender_user_id, sender_name, sender_guild_tag, body, is_deleted, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
        ).bind(msg.id, msg.roomKey, msg.senderUserId, msg.senderName, msg.senderGuildTag, msg.body, msg.createdAt).run();
      } catch (_) {
        // استمرار العمل الفوري داخل Durable Object
      }
    }

    this._broadcastToRoom(roomKey, msg);
    return { ok: true, message: msg };
  }

  getHistory(viewer, { scope = 'global', guildId = null, limit = 50 } = {}) {
    if (scope === 'guild') {
      if (!viewer || !viewer.guildId || !guildId || viewer.guildId !== guildId) {
        return { ok: false, error: 'غير مصرح لك بقراءة دردشة هذه النقابة.', code: 'FORBIDDEN_ROOM', messages: [] };
      }
    }
    const roomKey = this._roomKeyFor(scope, scope === 'guild' ? viewer?.guildId : null);
    if (!roomKey) return { ok: false, error: 'غرفة غير صالحة.', messages: [] };

    const buf = this._getRoomBuffer(roomKey);
    const max = Math.max(1, Math.min(CHAT_LIMITS.ROOM_BUFFER_SIZE, Number(limit) || 50));
    const viewerId = viewer?.userId || null;
    const filtered = viewerId
      ? buf.filter((m) => !this.isBlocked(viewerId, m.senderUserId))
      : buf;

    return { ok: true, roomKey, messages: filtered.slice(-max) };
  }

  _broadcastToRoom(roomKey, msg) {
    const packet = JSON.stringify({ type: 'chat.message', message: msg });
    for (const [ws, meta] of this.sockets.entries()) {
      if (meta.roomKey !== roomKey) continue;
      if (this.isBlocked(meta.userId, msg.senderUserId)) continue;
      try {
        ws.send(packet);
      } catch (_) {
        this.sockets.delete(ws);
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);

    // ترقية اتصال WebSocket للغرفة العالمية أو غرفة النقابة
    if (request.headers.get('Upgrade') === 'websocket') {
      const scope = url.searchParams.get('scope') === 'guild' ? 'guild' : 'global';
      const userId = request.headers.get('x-user-id') || '';
      const displayName = decodeURIComponent(request.headers.get('x-user-name') || 'مملكة');
      const guildId = request.headers.get('x-guild-id') || '';
      const guildTag = decodeURIComponent(request.headers.get('x-guild-tag') || '');
      const requestedGuild = url.searchParams.get('guildId') || guildId;

      if (!userId) return new Response('Unauthorized', { status: 401 });
      if (scope === 'guild' && (!guildId || guildId !== requestedGuild)) {
        return new Response('Forbidden guild room', { status: 403 });
      }

      const roomKey = this._roomKeyFor(scope, scope === 'guild' ? guildId : null);
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();

      const meta = { userId, displayName, guildId: guildId || null, guildTag, roomKey, scope };
      this.sockets.set(server, meta);

      // إرسال آخر الرسائل غير المحظورة عند الدخول
      const history = this.getHistory(meta, { scope, guildId: meta.guildId, limit: 40 });
      server.send(JSON.stringify({ type: 'chat.history', roomKey, messages: history.messages }));

      server.addEventListener('message', async (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'chat.send') {
            const res = await this.sendMessage(meta, { scope: meta.scope, guildId: meta.guildId, text: data.text });
            if (!res.ok) server.send(JSON.stringify({ type: 'chat.error', ...res }));
          } else if (data.type === 'chat.block') {
            const res = this.blockUser(meta.userId, data.targetUserId);
            server.send(JSON.stringify({ type: 'chat.ack', action: 'block', ...res }));
          } else if (data.type === 'chat.unblock') {
            const res = this.unblockUser(meta.userId, data.targetUserId);
            server.send(JSON.stringify({ type: 'chat.ack', action: 'unblock', ...res }));
          } else if (data.type === 'chat.report') {
            const res = await this.reportMessage({
              reporterUserId: meta.userId,
              targetUserId: data.targetUserId,
              messageId: data.messageId,
              roomKey: meta.roomKey,
              reason: data.reason,
              details: data.details,
            });
            server.send(JSON.stringify({ type: 'chat.ack', action: 'report', ok: res.ok, reportId: res.report.id }));
          } else if (data.type === 'ping') {
            server.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
          }
        } catch (_) {
          server.send(JSON.stringify({ type: 'chat.error', error: 'صيغة رسالة غير صالحة.' }));
        }
      });

      const cleanup = () => this.sockets.delete(server);
      server.addEventListener('close', cleanup);
      server.addEventListener('error', cleanup);

      return new Response(null, { status: 101, webSocket: client });
    }

    // واجهات HTTP الداخلية من الـ Router
    if (request.method === 'POST' && url.pathname === '/send') {
      const body = await request.json();
      const res = await this.sendMessage(body.sender, body.payload);
      return Response.json(res, { status: res.ok ? 200 : (res.code === 'FORBIDDEN_ROOM' ? 403 : 400) });
    }
    if (request.method === 'POST' && url.pathname === '/history') {
      const body = await request.json();
      const res = this.getHistory(body.viewer, body.query);
      return Response.json(res, { status: res.ok ? 200 : 403 });
    }
    if (request.method === 'POST' && url.pathname === '/block') {
      const body = await request.json();
      const res = body.unblock
        ? this.unblockUser(body.blockerUserId, body.blockedUserId)
        : this.blockUser(body.blockerUserId, body.blockedUserId);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/mute') {
      const body = await request.json();
      const res = body.unmute
        ? this.unmuteUser(body.userId)
        : this.muteUser(body.userId, body.durationMs);
      return Response.json(res);
    }
    if (request.method === 'POST' && url.pathname === '/report') {
      const body = await request.json();
      const res = await this.reportMessage(body);
      return Response.json(res);
    }

    return new Response('Not found', { status: 404 });
  }
}
