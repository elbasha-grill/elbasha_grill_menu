/* مشويات الباشا — منيو تفاعلي
   كل حاجة هنا من غير أي مكتبات: رسم الأصناف، السلة، الأصوات، والحركات. */
(function () {
    'use strict';

    var MENU = window.MENU || [];
    var WHATSAPP = window.WHATSAPP || '201007475474';

    var state = { active: MENU.length ? MENU[0].id : '', cart: {} };

    /* ================= الأصوات (Web Audio، من غير ملفات) ================= */

    var Sound = (function () {
        var ctx = null;
        var muted = false;

        function audio() {
            if (muted) return null;
            var Ctor = window.AudioContext || window.webkitAudioContext;
            if (!Ctor) return null;
            if (!ctx) {
                try { ctx = new Ctor(); } catch (e) { return null; }
            }
            if (ctx.state === 'suspended') { ctx.resume(); }
            return ctx;
        }

        function tone(freq, to, dur, type, gain, delay) {
            var a = audio();
            if (!a) return;
            var t0 = a.currentTime + (delay || 0);
            var osc = a.createOscillator();
            var g = a.createGain();
            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(freq, t0);
            if (to) { osc.frequency.exponentialRampToValueAtTime(to, t0 + dur); }
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(gain, t0 + 0.014);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            osc.connect(g);
            g.connect(a.destination);
            osc.start(t0);
            osc.stop(t0 + dur + 0.03);
        }

        function sizzle(dur, gain, freq, q, delay) {
            var a = audio();
            if (!a) return;
            var t0 = a.currentTime + (delay || 0);
            var frames = Math.max(1, Math.floor(a.sampleRate * dur));
            var buffer = a.createBuffer(1, frames, a.sampleRate);
            var data = buffer.getChannelData(0);
            for (var i = 0; i < frames; i += 1) { data[i] = Math.random() * 2 - 1; }
            var src = a.createBufferSource();
            src.buffer = buffer;
            var filter = a.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(freq, t0);
            filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 0.55), t0 + dur);
            filter.Q.value = q || 1.1;
            var g = a.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            src.connect(filter);
            filter.connect(g);
            g.connect(a.destination);
            src.start(t0);
            src.stop(t0 + dur + 0.02);
        }

        return {
            isMuted: function () { return muted; },
            setMuted: function (v) { muted = !!v; if (!muted) { audio(); } },
            add: function () { sizzle(0.17, 0.05, 2600, 1.3, 0); tone(660, 990, 0.1, 'triangle', 0.05, 0); },
            remove: function () { tone(520, 300, 0.11, 'triangle', 0.04, 0); sizzle(0.08, 0.02, 1200, 1, 0); },
            tab: function () { sizzle(0.07, 0.022, 1500, 0.7, 0); tone(392, 494, 0.07, 'sine', 0.022, 0); },
            order: function () {
                tone(523.25, null, 0.17, 'sine', 0.05, 0);
                tone(659.25, null, 0.17, 'sine', 0.045, 0.085);
                tone(783.99, null, 0.24, 'sine', 0.04, 0.17);
                sizzle(0.24, 0.018, 3200, 0.8, 0.02);
            }
        };
    })();

    /* ================= أدوات ================= */

    function $(id) { return document.getElementById(id); }
    function fmt(n) { return Number(n).toLocaleString('en-US'); }

    function itemsLabel(n) {
        if (n === 1) return 'صنف واحد في السلة';
        if (n === 2) return 'صنفين في السلة';
        if (n <= 10) return n + ' أصناف في السلة';
        return n + ' صنف في السلة';
    }

    function keyOf(name, size) { return name + '|' + (size || ''); }

    /* ================= شرارات ونار ================= */

    function makeEmbers() {
        var host = $('embers');
        if (!host) return;
        var html = '';
        for (var i = 0; i < 16; i += 1) {
            var r1 = Math.random(), r2 = Math.random(), r3 = Math.random(), r4 = Math.random();
            html += '<span class="basha-ember" style="--x:' + (r1 * 96 + 2).toFixed(1) + '%;--sz:' +
                (2 + r2 * 4).toFixed(1) + 'px;--dur:' + (6 + r3 * 7).toFixed(1) + 's;--delay:-' +
                (r4 * 9).toFixed(1) + 's"></span>';
        }
        host.innerHTML = html;
    }

    function ripple(button, event) {
        var box = button.getBoundingClientRect();
        var size = Math.max(box.width, box.height);
        var dot = document.createElement('span');
        dot.className = 'basha-ripple';
        dot.style.width = size + 'px';
        dot.style.height = size + 'px';
        dot.style.left = (event.clientX - box.left - size / 2) + 'px';
        dot.style.top = (event.clientY - box.top - size / 2) + 'px';
        button.appendChild(dot);
        window.setTimeout(function () { if (dot.parentNode) { dot.parentNode.removeChild(dot); } }, 640);
    }

    function spark(button) {
        var box = button.getBoundingClientRect();
        for (var i = 0; i < 7; i += 1) {
            var dot = document.createElement('span');
            dot.className = 'basha-spark';
            dot.style.left = (box.left + box.width / 2) + 'px';
            dot.style.top = (box.top + box.height / 2) + 'px';
            document.body.appendChild(dot);
            var angle = (Math.PI * 2 * i) / 7 + Math.random();
            var dist = 24 + Math.random() * 26;
            var dx = Math.cos(angle) * dist;
            var dy = Math.sin(angle) * dist;
            var anim = dot.animate([
                { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(0.2)', opacity: 0 }
            ], { duration: 460 + Math.random() * 180, easing: 'cubic-bezier(.2,.7,.3,1)' });
            anim.onfinish = (function (el) { return function () { if (el.parentNode) { el.parentNode.removeChild(el); } }; })(dot);
        }
    }

    function fly(button) {
        var bar = $('bar');
        if (!bar || !button.animate) return;
        var from = button.getBoundingClientRect();
        var to = bar.getBoundingClientRect();
        var chip = document.createElement('span');
        chip.className = 'basha-fly';
        chip.textContent = '+';
        document.body.appendChild(chip);
        var x0 = from.left + from.width / 2;
        var y0 = from.top + from.height / 2;
        var x1 = to.left + 24;
        var y1 = to.top + to.height / 2;
        var anim = chip.animate([
            { transform: 'translate(' + x0 + 'px, ' + y0 + 'px) scale(1)', opacity: 1 },
            { transform: 'translate(' + ((x0 + x1) / 2) + 'px, ' + (Math.min(y0, y1) - 46) + 'px) scale(1.18)', opacity: 1, offset: 0.55 },
            { transform: 'translate(' + x1 + 'px, ' + y1 + 'px) scale(0.3)', opacity: 0 }
        ], { duration: 560, easing: 'cubic-bezier(.35,.05,.3,1)' });
        anim.onfinish = function () { if (chip.parentNode) { chip.parentNode.removeChild(chip); } };
    }

    function bump() {
        var bar = $('bar');
        if (!bar) return;
        bar.classList.remove('is-bump');
        void bar.offsetWidth;
        bar.classList.add('is-bump');
        window.setTimeout(function () { bar.classList.remove('is-bump'); }, 500);
    }

    /* ================= عدّاد الإجمالي ================= */

    var shownTotal = 0;
    var totalRaf = 0;

    function animateTotal(to) {
        var from = shownTotal;
        if (from === to) return;
        if (totalRaf) { cancelAnimationFrame(totalRaf); }
        var t0 = performance.now();
        function tick(now) {
            var t = Math.min(1, (now - t0) / 420);
            var eased = 1 - Math.pow(1 - t, 3);
            shownTotal = Math.round(from + (to - from) * eased);
            $('bar-total').textContent = fmt(shownTotal);
            if (t < 1) { totalRaf = requestAnimationFrame(tick); } else { shownTotal = to; $('bar-total').textContent = fmt(to); }
        }
        totalRaf = requestAnimationFrame(tick);
    }

    /* ================= رسم المنيو ================= */

    function renderTabs() {
        var host = $('tabs');
        var html = '';
        MENU.forEach(function (c) {
            html += '<button type="button" class="basha-tab' + (c.id === state.active ? ' is-on' : '') +
                '" data-cat="' + c.id + '" aria-pressed="' + (c.id === state.active) + '">' + c.title + '</button>';
        });
        host.innerHTML = html;
    }

    function buyButton(item, price, size) {
        var key = keyOf(item.n, size);
        var qty = state.cart[key] ? state.cart[key].qty : 0;
        var label = size || 'أضف';
        return '<button type="button" class="basha-buy' + (qty ? ' is-in' : '') + '"' +
            ' data-name="' + item.n.replace(/"/g, '&quot;') + '"' +
            ' data-price="' + price + '"' +
            (size ? ' data-size="' + size.replace(/"/g, '&quot;') + '"' : '') +
            ' aria-label="أضف ' + item.n + (size ? ' ' + size : '') + ' بـ ' + price + ' جنيه">' +
            '<span class="basha-buy-plus" aria-hidden="true">+</span>' +
            '<span class="basha-buy-txt"><span class="basha-buy-size">' + label + '</span>' +
            '<span class="basha-buy-price">' + price + '</span></span>' +
            '<span class="basha-buy-qty">' + (qty ? '×' + qty : '') + '</span>' +
            '</button>';
    }

    function renderCategory() {
        var cat = null;
        for (var i = 0; i < MENU.length; i += 1) { if (MENU[i].id === state.active) { cat = MENU[i]; } }
        if (!cat) { cat = MENU[0]; }

        $('sec-title').textContent = cat.title;
        var note = $('sec-note');
        if (cat.note) { note.textContent = cat.note; note.hidden = false; } else { note.hidden = true; }

        var head = $('sec-head');
        head.style.animation = 'none';
        void head.offsetWidth;
        head.style.animation = '';

        var body = $('sec-body');
        var compact = cat.id === 'extras';
        var html = '';

        if (compact) {
            html = '<ul class="basha-compact">';
            cat.items.forEach(function (item) {
                html += '<li><span class="basha-compact-name">' + item.n + '</span>' + buyButton(item, item.p || 0) + '</li>';
            });
            html += '</ul>';
        } else {
            html = '<ul class="basha-items">';
            cat.items.forEach(function (item, index) {
                html += '<li class="basha-item" style="--d:' + (index * 26) + 'ms">' +
                    '<span class="basha-glare" aria-hidden="true"></span>' +
                    '<div class="basha-item-head"><h3>' + item.n + '</h3>' +
                    (item.badge ? '<span class="basha-serves">' + item.badge + '</span>' : '') +
                    '</div>' +
                    (item.d ? '<p class="basha-desc">' + item.d + '</p>' : '') +
                    '<div class="basha-prices">';
                if (item.s) {
                    item.s.forEach(function (pair) { html += buyButton(item, pair[1], pair[0]); });
                } else {
                    html += buyButton(item, item.p || 0);
                }
                html += '</div></li>';
            });
            html += '</ul>';
        }

        body.innerHTML = html;
    }

    /* ================= السلة ================= */

    function lines() {
        return Object.keys(state.cart).map(function (k) { return state.cart[k]; });
    }

    function totals() {
        var count = 0;
        var total = 0;
        lines().forEach(function (l) { count += l.qty; total += l.qty * l.price; });
        return { count: count, total: total };
    }

    function waHref() {
        var text = 'طلب من منيو مشويات الباشا:\n\n' + lines().map(function (l) {
            return '• ' + l.name + (l.size ? ' (' + l.size + ')' : '') + ' × ' + l.qty + ' = ' + fmt(l.price * l.qty) + ' ج.م';
        }).join('\n') + '\n\nالإجمالي: ' + fmt(totals().total) + ' ج.م';
        return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
    }

    function renderCart() {
        var cart = $('cart');
        var list = lines();
        var t = totals();

        $('bar-count').textContent = t.count ? itemsLabel(t.count) : 'السلة فاضية';
        animateTotal(t.total);

        var order = $('bar-order');
        if (t.count) {
            order.classList.remove('is-off');
            order.setAttribute('href', waHref());
        } else {
            order.classList.add('is-off');
            order.setAttribute('href', '#');
        }

        if (!list.length) {
            cart.hidden = true;
            $('lines').innerHTML = '';
            return;
        }

        cart.hidden = false;
        $('lines').innerHTML = list.map(function (l) {
            return '<li><div class="basha-line-name"><span>' + l.name + (l.size ? ' — ' + l.size : '') + '</span>' +
                '<span class="basha-line-price">' + fmt(l.price * l.qty) + ' ج.م</span></div>' +
                '<div class="basha-stepper">' +
                '<button type="button" data-step="-1" data-key="' + l.key + '" aria-label="قلل ' + l.name + '">−</button>' +
                '<span>' + l.qty + '</span>' +
                '<button type="button" data-step="1" data-key="' + l.key + '" aria-label="زود ' + l.name + '">+</button>' +
                '</div></li>';
        }).join('');
    }

    /* يحدّث أزرار الصنف نفسه من غير ما يعيد رسم الصفحة كلها */
    function syncButtons() {
        var buttons = document.querySelectorAll('.basha-buy[data-name]');
        Array.prototype.forEach.call(buttons, function (btn) {
            var key = keyOf(btn.getAttribute('data-name'), btn.getAttribute('data-size') || undefined);
            var qty = state.cart[key] ? state.cart[key].qty : 0;
            btn.classList.toggle('is-in', qty > 0);
            var chip = btn.querySelector('.basha-buy-qty');
            if (chip) { chip.textContent = qty ? '×' + qty : ''; }
        });
    }

    function add(btn, event) {
        var name = btn.getAttribute('data-name');
        var size = btn.getAttribute('data-size') || undefined;
        var price = Number(btn.getAttribute('data-price'));
        var key = keyOf(name, size);
        var line = state.cart[key];
        if (line) { line.qty += 1; } else { state.cart[key] = { key: key, name: name, size: size, price: price, qty: 1 }; }

        if (event) { ripple(btn, event); }
        spark(btn);
        fly(btn);
        Sound.add();
        bump();
        syncButtons();
        renderCart();
    }

    function step(key, delta) {
        var line = state.cart[key];
        if (!line) return;
        line.qty += delta;
        if (line.qty <= 0) { delete state.cart[key]; }
        if (delta > 0) { Sound.add(); } else { Sound.remove(); }
        bump();
        syncButtons();
        renderCart();
    }

    /* ================= الأحداث ================= */

    function wire() {
        $('tabs').addEventListener('click', function (event) {
            var tab = event.target.closest('.basha-tab');
            if (!tab) return;
            var id = tab.getAttribute('data-cat');
            if (id === state.active) return;
            state.active = id;
            Array.prototype.forEach.call(document.querySelectorAll('.basha-tab'), function (el) {
                var on = el.getAttribute('data-cat') === id;
                el.classList.toggle('is-on', on);
                el.setAttribute('aria-pressed', String(on));
            });
            Sound.tab();
            renderCategory();
        });

        $('sec-body').addEventListener('click', function (event) {
            var btn = event.target.closest('.basha-buy');
            if (!btn) return;
            add(btn, event);
        });

        $('lines').addEventListener('click', function (event) {
            var btn = event.target.closest('button[data-step]');
            if (!btn) return;
            step(btn.getAttribute('data-key'), Number(btn.getAttribute('data-step')));
        });

        $('clear').addEventListener('click', function () {
            state.cart = {};
            Sound.remove();
            syncButtons();
            renderCart();
        });

        $('bar-order').addEventListener('click', function (event) {
            if (this.classList.contains('is-off')) { event.preventDefault(); return; }
            Sound.order();
        });

        /* ميل الكارت مع حركة الماوس + الإضاءة اللي تتبع المؤشر */
        $('sec-body').addEventListener('pointermove', function (event) {
            if (event.pointerType === 'touch') return;
            var card = event.target.closest('.basha-item');
            if (!card) return;
            var box = card.getBoundingClientRect();
            var px = (event.clientX - box.left) / box.width;
            var py = (event.clientY - box.top) / box.height;
            card.style.setProperty('--mx', (event.clientX - box.left) + 'px');
            card.style.setProperty('--my', (event.clientY - box.top) + 'px');
            card.style.setProperty('--rx', ((0.5 - py) * 5).toFixed(2) + 'deg');
            card.style.setProperty('--ry', ((px - 0.5) * 5).toFixed(2) + 'deg');
        });

        $('sec-body').addEventListener('pointerleave', function (event) {
            var card = event.target.closest ? event.target.closest('.basha-item') : null;
            if (!card) return;
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        }, true);

        /* زرار الصوت */
        var soundBtn = $('sound');
        var stored = null;
        try { stored = window.localStorage.getItem('basha-sound'); } catch (e) { stored = null; }
        var muted = stored === 'off';
        Sound.setMuted(muted);
        paintSound(muted);
        soundBtn.addEventListener('click', function () {
            muted = !muted;
            Sound.setMuted(muted);
            paintSound(muted);
            try { window.localStorage.setItem('basha-sound', muted ? 'off' : 'on'); } catch (e) { /* متجاهل */ }
            if (!muted) { Sound.tab(); }
        });
    }

    function paintSound(muted) {
        var btn = $('sound');
        btn.classList.toggle('is-off', muted);
        btn.classList.toggle('is-on', !muted);
        btn.setAttribute('aria-pressed', String(!muted));
        btn.setAttribute('aria-label', muted ? 'تشغيل الأصوات' : 'كتم الأصوات');
    }

    /* ================= تشغيل ================= */

    if (!MENU.length) { return; }

    document.getElementById('wa-top').setAttribute('href', 'https://wa.me/' + WHATSAPP);
    $('wa-num').textContent = WHATSAPP.replace(/^20/, '0');

    makeEmbers();
    renderTabs();
    renderCategory();
    renderCart();
    wire();
})();
