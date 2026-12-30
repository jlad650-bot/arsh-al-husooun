/* =========================================================
   عرش الحصون v4.0.0 — Live Online Client (ArshOnline)
   متصل مباشرة بـ Cloudflare Workers + Durable Objects + WebSocket
   ========================================================= */
(function () {
  'use strict';

  var API_BASE = 'https://arsh-al-husooun-online.arsh-al-husooun.workers.dev';
  var SESSION_KEY = 'arsh_online_session_v1';
  var BLOCKED_LOCAL_KEY = 'arsh_online_blocked_v1';

  function safeJsonParse(raw, fallback) {
    try { return JSON.parse(raw); } catch (_) { return fallback; }
  }

  function loadSession() {
    try { return safeJsonParse(localStorage.getItem(SESSION_KEY) || '', null); } catch (_) { return null; }
  }

  function saveSession(sess) {
    try {
      if (sess) localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      else localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function loadLocalBlocked() {
    try {
      var arr = safeJsonParse(localStorage.getItem(BLOCKED_LOCAL_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function saveLocalBlocked(arr) {
    try { localStorage.setItem(BLOCKED_LOCAL_KEY, JSON.stringify(arr)); } catch (_) {}
  }

  function wsUrl(params, token) {
    var base = API_BASE.replace(/^http/i, 'ws');
    var qs = new URLSearchParams();
    Object.keys(params || {}).forEach(function (k) {
      if (params[k] !== null && params[k] !== undefined && params[k] !== '') {
        qs.set(k, String(params[k]));
      }
    });
    qs.set('token', token || '');
    return base + '/ws?' + qs.toString();
  }

  function createOnlineClient() {
    var listeners = {};
    var saved = loadSession();

    var client = {
      baseUrl: API_BASE,
      token: saved && saved.token ? saved.token : null,
      userId: saved && saved.userId ? saved.userId : null,
      displayName: saved && saved.displayName ? saved.displayName : null,
      status: 'offline', // 'online' | 'reconnecting' | 'offline'
      snapshot: null,
      leaderboard: null,
      guilds: [],
      serverCapitalId: 0,
      onlinePlayers: 0,
      blockedIds: loadLocalBlocked(),
      chatHistory: { global: [], guild: [] },
      chatRoomKeys: { global: 'global', guild: null },
      worldWs: null,
      chatGlobalWs: null,
      chatGuildWs: null,
      chatGuildId: null,
      _reconnectMs: 2500,
      _worldTimer: null,
      _globalChatTimer: null,
      _guildChatTimer: null,
      _pingTimer: null,
      _closed: false,
      _connecting: false,
      _bootPromise: null,
    };

    function emit(ev, data) {
      var list = listeners[ev];
      if (!list) return;
      for (var i = 0; i < list.length; i++) {
        try { list[i](data); } catch (_) {}
      }
    }

    function setStatus(nextStatus) {
      if (client.status === nextStatus) return;
      client.status = nextStatus;
      emit('status', nextStatus);
    }

    function request(path, opts) {
      opts = opts || {};
      var method = opts.method || 'GET';
      var headers = {};
      if (client.token) headers.Authorization = 'Bearer ' + client.token;
      var fetchOpts = { method: method, headers: headers };
      if (opts.body !== undefined && opts.body !== null) {
        headers['Content-Type'] = 'application/json';
        fetchOpts.body = JSON.stringify(opts.body);
      }
      return fetch(API_BASE + path, fetchOpts)
        .then(function (res) {
          return res.json().catch(function () {
            return { ok: false, error: 'HTTP ' + res.status };
          }).then(function (data) {
            if (!res.ok && data.ok !== false) data.ok = false;
            data._httpStatus = res.status;
            return data;
          });
        })
        .catch(function () {
          return { ok: false, error: 'لا يوجد اتصال بالسيرفر حالياً.', code: 'NETWORK_ERROR' };
        });
    }

    function applySnapshot(snap) {
      if (!snap || !snap.player) return;
      client.snapshot = snap;
      client.userId = snap.player.userId || client.userId;
      client.displayName = snap.player.displayName || client.displayName;
      if (typeof snap.player.capitalCastleId === 'number') {
        client.serverCapitalId = snap.player.capitalCastleId;
      }
      if (typeof snap.onlinePlayers === 'number') {
        client.onlinePlayers = snap.onlinePlayers;
      }
      if (client.token) {
        saveSession({ token: client.token, userId: client.userId, displayName: client.displayName });
      }
      emit('snapshot', snap);
    }

    function mapBlocked(messages) {
      if (!Array.isArray(messages)) return [];
      return messages.filter(function (m) {
        return client.blockedIds.indexOf(m.senderUserId) === -1;
      });
    }

    function pushUniqueMessage(scope, msg) {
      if (!msg || !msg.id) return false;
      var arr = client.chatHistory[scope] || (client.chatHistory[scope] = []);
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === msg.id) return false;
      }
      arr.push(msg);
      if (arr.length > 120) arr.splice(0, arr.length - 120);
      return true;
    }

    function startPingLoop() {
      if (client._pingTimer) return;
      client._pingTimer = setInterval(function () {
        var pkt = JSON.stringify({ type: 'ping' });
        [client.worldWs, client.chatGlobalWs, client.chatGuildWs].forEach(function (ws) {
          if (ws && ws.readyState === 1) {
            try { ws.send(pkt); } catch (_) {}
          }
        });
      }, 25000);
    }

    function connectWorldSocket() {
      if (client._closed || !client.token || typeof WebSocket === 'undefined') return;
      if (client._worldTimer) { clearTimeout(client._worldTimer); client._worldTimer = null; }
      if (client.worldWs) {
        try { client.worldWs.onclose = null; client.worldWs.close(); } catch (_) {}
      }
      var ws;
      try {
        ws = new WebSocket(wsUrl({ channel: 'world' }, client.token));
      } catch (_) {
        setStatus('reconnecting');
        client._worldTimer = setTimeout(connectWorldSocket, client._reconnectMs);
        return;
      }
      client.worldWs = ws;
      ws.onopen = function () {
        client._reconnectMs = 2500;
        setStatus('online');
        startPingLoop();
      };
      ws.onmessage = function (ev) {
        var msg = safeJsonParse(ev.data, null);
        if (!msg) return;
        if (msg.type === 'world.snapshot' && msg.data) {
          applySnapshot(msg.data);
        } else if (msg.type === 'castle.updated' || msg.type === 'march.dispatched' || msg.type === 'march.resolved' || msg.type === 'season.rollover') {
          emit(msg.type, msg);
        }
      };
      ws.onerror = function () {
        if (client.status === 'online') setStatus('reconnecting');
      };
      ws.onclose = function () {
        if (client._closed) return;
        setStatus('reconnecting');
        var delay = client._reconnectMs;
        client._reconnectMs = Math.min(8000, Math.round(client._reconnectMs * 1.4));
        client._worldTimer = setTimeout(connectWorldSocket, delay);
      };
    }

    function connectChatSocket(scope, guildId) {
      if (client._closed || !client.token || typeof WebSocket === 'undefined') return;
      var isGuild = scope === 'guild';
      if (isGuild && !guildId) {
        closeGuildChat();
        return;
      }
      if (isGuild) {
        if (client._guildChatTimer) { clearTimeout(client._guildChatTimer); client._guildChatTimer = null; }
        if (client.chatGuildWs) {
          try { client.chatGuildWs.onclose = null; client.chatGuildWs.close(); } catch (_) {}
        }
        client.chatGuildId = guildId;
      } else {
        if (client._globalChatTimer) { clearTimeout(client._globalChatTimer); client._globalChatTimer = null; }
        if (client.chatGlobalWs) {
          try { client.chatGlobalWs.onclose = null; client.chatGlobalWs.close(); } catch (_) {}
        }
      }

      var params = { channel: 'chat', scope: scope };
      if (isGuild) params.guildId = guildId;

      var ws;
      try {
        ws = new WebSocket(wsUrl(params, client.token));
      } catch (_) {
        if (isGuild) {
          client._guildChatTimer = setTimeout(function () { connectChatSocket('guild', guildId); }, 3000);
        } else {
          client._globalChatTimer = setTimeout(function () { connectChatSocket('global'); }, 3000);
        }
        return;
      }

      if (isGuild) client.chatGuildWs = ws;
      else client.chatGlobalWs = ws;

      ws.onmessage = function (ev) {
        var msg = safeJsonParse(ev.data, null);
        if (!msg) return;
        if (msg.type === 'chat.history') {
          client.chatRoomKeys[scope] = msg.roomKey || (isGuild ? 'guild:' + guildId : 'global');
          client.chatHistory[scope] = mapBlocked(msg.messages || []);
          emit('chat.history', { scope: scope, roomKey: client.chatRoomKeys[scope], messages: client.chatHistory[scope] });
        } else if (msg.type === 'chat.message' && msg.message) {
          if (client.blockedIds.indexOf(msg.message.senderUserId) !== -1) return;
          if (pushUniqueMessage(scope, msg.message)) {
            emit('chat.message', { scope: scope, message: msg.message });
          }
        } else if (msg.type === 'chat.error') {
          emit('chat.error', { scope: scope, error: msg.error || 'تعذر إرسال الرسالة.', code: msg.code });
        } else if (msg.type === 'chat.ack') {
          emit('chat.ack', { scope: scope, ack: msg });
        }
      };

      ws.onclose = function () {
        if (client._closed) return;
        if (isGuild) {
          if (client.chatGuildId === guildId) {
            client._guildChatTimer = setTimeout(function () { connectChatSocket('guild', guildId); }, 3500);
          }
        } else {
          client._globalChatTimer = setTimeout(function () { connectChatSocket('global'); }, 3500);
        }
      };
    }

    function closeGuildChat() {
      if (client._guildChatTimer) { clearTimeout(client._guildChatTimer); client._guildChatTimer = null; }
      if (client.chatGuildWs) {
        try { client.chatGuildWs.onclose = null; client.chatGuildWs.close(); } catch (_) {}
        client.chatGuildWs = null;
      }
      client.chatGuildId = null;
      client.chatHistory.guild = [];
      client.chatRoomKeys.guild = null;
    }

    function ensureGuildChatSynced() {
      var g = client.snapshot && client.snapshot.player && client.snapshot.player.guild;
      if (g && g.id) {
        if (client.chatGuildId !== g.id || !client.chatGuildWs || client.chatGuildWs.readyState > 1) {
          connectChatSocket('guild', g.id);
        }
      } else {
        closeGuildChat();
      }
    }

    function loginGuest(preferredName) {
      var body = {};
      if (preferredName) body.displayName = String(preferredName).trim().slice(0, 28);
      return request('/api/auth/guest', { method: 'POST', body: body }).then(function (data) {
        if (data && data.ok && data.token) {
          client.token = data.token;
          client.userId = data.userId;
          client.displayName = data.displayName;
          saveSession({ token: data.token, userId: data.userId, displayName: data.displayName });
        }
        return data;
      });
    }

    client.on = function (ev, fn) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
      return function () {
        listeners[ev] = (listeners[ev] || []).filter(function (x) { return x !== fn; });
      };
    };

    client.connect = function (preferredName) {
      if (client._bootPromise) return client._bootPromise;
      client._closed = false;
      setStatus('reconnecting');

      function fetchSnapshotWithRetry(triesLeft) {
        return request('/api/world/snapshot').then(function (snap) {
          if (snap && snap.ok && snap.player) return snap;
          var st = snap && snap._httpStatus;
          if (triesLeft > 0 && (st === 404 || st >= 500 || (snap && snap.code === 'NETWORK_ERROR'))) {
            return new Promise(function (resolve) { setTimeout(resolve, 450); }).then(function () {
              return fetchSnapshotWithRetry(triesLeft - 1);
            });
          }
          return snap;
        });
      }

      var step;
      if (client.token) {
        step = fetchSnapshotWithRetry(2).then(function (snap) {
          if (snap && snap.ok && snap.player) return { ok: true, snap: snap };
          if (snap && (snap._httpStatus === 401 || snap._httpStatus === 404)) {
            client.token = null;
            saveSession(null);
            return loginGuest(preferredName).then(function (auth) {
              if (!auth || !auth.ok) return { ok: false, error: auth && auth.error };
              return fetchSnapshotWithRetry(2).then(function (s2) {
                return s2 && s2.ok ? { ok: true, snap: s2 } : { ok: false, error: s2 && s2.error };
              });
            });
          }
          return { ok: false, error: snap && snap.error };
        });
      } else {
        step = loginGuest(preferredName).then(function (auth) {
          if (!auth || !auth.ok) return { ok: false, error: auth && auth.error };
          return fetchSnapshotWithRetry(2).then(function (s2) {
            return s2 && s2.ok ? { ok: true, snap: s2 } : { ok: false, error: s2 && s2.error };
          });
        });
      }

      client._bootPromise = step.then(function (res) {
        client._bootPromise = null;
        if (!res.ok) {
          setStatus('offline');
          // Auto-retry in background
          setTimeout(function () {
            if (!client._closed && client.status === 'offline') client.connect(preferredName);
          }, 5000);
          return res;
        }
        applySnapshot(res.snap);
        connectWorldSocket();
        connectChatSocket('global');
        ensureGuildChatSynced();
        client.refreshLeaderboard().catch(function () {});
        return res;
      }).catch(function () {
        client._bootPromise = null;
        setStatus('offline');
        return { ok: false, error: 'تعذر الاتصال بالسيرفر.' };
      });
      return client._bootPromise;
    };

    client.refreshSnapshot = function () {
      if (!client.token) return Promise.resolve({ ok: false });
      return request('/api/world/snapshot').then(function (snap) {
        if (snap && snap.ok && snap.player) {
          applySnapshot(snap);
          ensureGuildChatSynced();
          setStatus('online');
        }
        return snap;
      });
    };

    client.refreshLeaderboard = function () {
      if (!client.token) return Promise.resolve({ ok: false });
      return request('/api/leaderboard').then(function (data) {
        if (data && data.ok) {
          client.leaderboard = data;
          client.guilds = data.guilds || [];
          emit('leaderboard', data);
        }
        return data;
      });
    };

    client.upgradeCastle = function (castleId) {
      var sid = (typeof castleId === 'number' && castleId >= 0) ? castleId : client.serverCapitalId;
      return request('/api/action/upgrade', { method: 'POST', body: { castleId: sid } }).then(function (res) {
        if (res && res.ok) client.refreshSnapshot();
        return res;
      });
    };

    client.collectTax = function () {
      return request('/api/action/tax', { method: 'POST', body: {} }).then(function (res) {
        if (res && res.ok) client.refreshSnapshot();
        return res;
      });
    };

    client.attack = function (opts) {
      opts = opts || {};
      return request('/api/action/attack', {
        method: 'POST',
        body: {
          fromCastleId: typeof opts.fromCastleId === 'number' ? opts.fromCastleId : client.serverCapitalId,
          toCastleId: typeof opts.toCastleId === 'number' ? opts.toCastleId : ((client.serverCapitalId + 1) % 10000),
          troops: Math.max(1, Math.floor(opts.troops || 1)),
          bridgeIds: Array.isArray(opts.bridgeIds) ? opts.bridgeIds : [],
          bridgeWaypoints: Array.isArray(opts.bridgeWaypoints) ? opts.bridgeWaypoints : [],
        },
      });
    };

    client.scout = function (opts) {
      opts = opts || {};
      return request('/api/action/scout', {
        method: 'POST',
        body: {
          fromCastleId: typeof opts.fromCastleId === 'number' ? opts.fromCastleId : client.serverCapitalId,
          toCastleId: typeof opts.toCastleId === 'number' ? opts.toCastleId : ((client.serverCapitalId + 1) % 10000),
          bridgeIds: Array.isArray(opts.bridgeIds) ? opts.bridgeIds : [],
          bridgeWaypoints: Array.isArray(opts.bridgeWaypoints) ? opts.bridgeWaypoints : [],
        },
      });
    };

    client.upgradeGear = function (gearId) {
      return request('/api/action/gear-upgrade', { method: 'POST', body: { gearId: gearId } }).then(function (res) {
        if (res && res.ok) client.refreshSnapshot();
        return res;
      });
    };

    client.createGuild = function (payload) {
      return request('/api/guilds/create', { method: 'POST', body: payload }).then(function (res) {
        if (res && res.ok) {
          return Promise.all([client.refreshSnapshot(), client.refreshLeaderboard()]).then(function () {
            ensureGuildChatSynced();
            return res;
          });
        }
        return res;
      });
    };

    client.joinGuild = function (guildId) {
      return request('/api/guilds/join', { method: 'POST', body: { guildId: guildId } }).then(function (res) {
        if (res && res.ok) {
          return Promise.all([client.refreshSnapshot(), client.refreshLeaderboard()]).then(function () {
            ensureGuildChatSynced();
            return res;
          });
        }
        return res;
      });
    };

    client.leaveGuild = function () {
      return request('/api/guilds/leave', { method: 'POST', body: {} }).then(function (res) {
        if (res && res.ok) {
          closeGuildChat();
          return Promise.all([client.refreshSnapshot(), client.refreshLeaderboard()]).then(function () {
            return res;
          });
        }
        return res;
      });
    };

    client.loadChatHistory = function (scope) {
      scope = scope === 'guild' ? 'guild' : 'global';
      var g = client.snapshot && client.snapshot.player && client.snapshot.player.guild;
      var guildId = scope === 'guild' ? (g ? g.id : null) : null;
      if (scope === 'guild' && !guildId) {
        return Promise.resolve({ ok: false, error: 'لست عضواً في نقابة بعد.', messages: [] });
      }
      var qs = new URLSearchParams({ scope: scope, limit: '50' });
      if (guildId) qs.set('guildId', guildId);
      return request('/api/chat/history?' + qs.toString()).then(function (res) {
        if (res && res.ok) {
          client.chatRoomKeys[scope] = res.roomKey || (scope === 'guild' ? 'guild:' + guildId : 'global');
          client.chatHistory[scope] = mapBlocked(res.messages || []);
          emit('chat.history', { scope: scope, roomKey: client.chatRoomKeys[scope], messages: client.chatHistory[scope] });
        }
        return res;
      });
    };

    client.sendChat = function (scope, text) {
      scope = scope === 'guild' ? 'guild' : 'global';
      var g = client.snapshot && client.snapshot.player && client.snapshot.player.guild;
      var guildId = scope === 'guild' ? (g ? g.id : null) : null;
      if (scope === 'guild' && !guildId) {
        return Promise.resolve({ ok: false, error: 'انضم إلى نقابة أولاً لإرسال رسائل في غرفة النقابة.' });
      }
      var ws = scope === 'guild' ? client.chatGuildWs : client.chatGlobalWs;
      if (ws && ws.readyState === 1) {
        try {
          ws.send(JSON.stringify({ type: 'chat.send', text: String(text || '') }));
          return Promise.resolve({ ok: true, via: 'ws' });
        } catch (_) {}
      }
      return request('/api/chat/send', {
        method: 'POST',
        body: { scope: scope, guildId: guildId, text: String(text || '') },
      }).then(function (res) {
        if (res && res.ok && res.message) {
          if (pushUniqueMessage(scope, res.message)) {
            emit('chat.message', { scope: scope, message: res.message });
          }
        }
        return res;
      });
    };

    client.blockUser = function (targetUserId, unblock) {
      if (!targetUserId || targetUserId === client.userId) return Promise.resolve({ ok: false });
      if (!unblock) {
        if (client.blockedIds.indexOf(targetUserId) === -1) client.blockedIds.push(targetUserId);
      } else {
        client.blockedIds = client.blockedIds.filter(function (id) { return id !== targetUserId; });
      }
      saveLocalBlocked(client.blockedIds);
      client.chatHistory.global = mapBlocked(client.chatHistory.global);
      client.chatHistory.guild = mapBlocked(client.chatHistory.guild);
      emit('chat.history', { scope: 'global', roomKey: 'global', messages: client.chatHistory.global });
      emit('chat.history', { scope: 'guild', roomKey: client.chatRoomKeys.guild, messages: client.chatHistory.guild });
      return request('/api/chat/block', {
        method: 'POST',
        body: { targetUserId: targetUserId, unblock: Boolean(unblock) },
      });
    };

    client.reportMessage = function (opts) {
      opts = opts || {};
      return request('/api/chat/report', {
        method: 'POST',
        body: {
          targetUserId: opts.targetUserId || null,
          messageId: opts.messageId || null,
          roomKey: opts.roomKey || 'global',
          reason: opts.reason || 'abuse',
          details: opts.details || '',
        },
      });
    };

    client.disconnect = function () {
      client._closed = true;
      if (client._pingTimer) { clearInterval(client._pingTimer); client._pingTimer = null; }
      if (client._worldTimer) { clearTimeout(client._worldTimer); client._worldTimer = null; }
      if (client._globalChatTimer) { clearTimeout(client._globalChatTimer); client._globalChatTimer = null; }
      closeGuildChat();
      if (client.worldWs) { try { client.worldWs.close(); } catch (_) {} client.worldWs = null; }
      if (client.chatGlobalWs) { try { client.chatGlobalWs.close(); } catch (_) {} client.chatGlobalWs = null; }
      setStatus('offline');
    };

    return client;
  }

  window.ArshOnline = createOnlineClient();
})();
