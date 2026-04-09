/* Secret Track · Service Worker v2.1
   Handles: background push, notification click (Snooze / View) */

self.addEventListener('install',  function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });

/* Show notification sent via postMessage from app */
self.addEventListener('message', function(e) {
  if (!e.data) return;
  var d = e.data;
  if (d.type === 'SHOW_NOTIF') {
    var opts = {
      body:    d.body  || '',
      icon:    d.icon  || './logo.png',
      badge:   './logo.png',
      vibrate: [200, 100, 200],
      tag:     d.tag   || 'st-notif-' + Date.now(),
      data:    { navTarget: d.navTarget || '', snoozeMins: d.snoozeMins || 10, body: d.body, title: d.title },
      actions: [
        { action: 'snooze', title: '\u23f0 Snooze' },
        { action: 'view',   title: '\ud83d\udc41\ufe0f View'  }
      ]
    };
    e.waitUntil(self.registration.showNotification(d.title || 'ST Alert', opts));
  }
});

/* Handle notification button clicks */
self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  var data   = e.notification.data || {};
  var action = e.action;

  if (action === 'snooze') {
    var mins = parseInt(data.snoozeMins) || 10;
    e.waitUntil(
      new Promise(function(resolve) {
        setTimeout(function() {
          self.registration.showNotification('\u23f0 Snoozed: ' + (data.title || 'Reminder'), {
            body:    data.body || '',
            icon:    './logo.png',
            vibrate: [200, 100, 200],
            data:    data,
            actions: [
              { action: 'snooze', title: '\u23f0 Snooze again' },
              { action: 'view',   title: '\ud83d\udc41\ufe0f View' }
            ]
          });
          resolve();
        }, mins * 60 * 1000);
      })
    );
    return;
  }

  /* View or default tap → open app and navigate */
  var navTarget = data.navTarget || '';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clients) {
      for (var i = 0; i < clients.length; i++) {
        var client = clients[i];
        if (client.url && 'focus' in client) {
          client.focus();
          if (navTarget) client.postMessage({ type: 'NAVIGATE', page: navTarget });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./?nav=' + navTarget);
      }
    })
  );
});