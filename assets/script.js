/* Brittania Electric — "The Main Breaker Panel" Interactions */
(function(){
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Voltage Scroll Meter + Header Shadow
  const hdr = document.querySelector('.hdr');
  const onScroll = () => {
    const h = document.documentElement;
    const max = Math.max(1, h.scrollHeight - h.clientHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / max));
    h.style.setProperty('--sp', p.toFixed(4));
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 18);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Skippable Main Breaker Throw Intro (Home only, once per session)
  const boot = document.querySelector('.boot');
  if (boot) {
    if (RM || sessionStorage.getItem('bp_intro')) {
      boot.remove();
    } else {
      sessionStorage.setItem('bp_intro', '1');
      boot.hidden = false;
      boot.setAttribute('aria-hidden', 'false');
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        boot.classList.add('open');
        setTimeout(() => { boot.classList.add('done'); }, 480);
        setTimeout(() => { boot.remove(); }, 950);
      };
      setTimeout(() => {
        boot.classList.add('on');
        const st = boot.querySelector('.boot-state');
        if (st) st.textContent = 'ENERGIZED · 24/7 SWFL';
      }, 360);
      const tEnd = setTimeout(finish, 1450);
      boot.addEventListener('click', () => { clearTimeout(tEnd); finish(); });
      window.addEventListener('keydown', () => { clearTimeout(tEnd); finish(); }, { once: true });
    }
  }

  // 3. Desktop Dropdown & Mobile Drawer
  const ddWrap = document.querySelector('.nav-dd-wrap');
  const ddBtn = document.querySelector('.dd-toggle');
  if (ddWrap && ddBtn) {
    const setOpen = (v) => {
      ddWrap.classList.toggle('open', v);
      ddBtn.setAttribute('aria-expanded', String(v));
    };
    ddBtn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!ddWrap.classList.contains('open')); });
    ddWrap.addEventListener('mouseenter', () => setOpen(true));
    ddWrap.addEventListener('mouseleave', () => setOpen(false));
    document.addEventListener('click', (e) => { if (!ddWrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(false); if (ddWrap.contains(document.activeElement)) document.activeElement.blur(); } });
  }
  const burger = document.querySelector('.burger');
  const mnav = document.getElementById('mnav');
  if (burger && mnav) {
    burger.addEventListener('click', () => {
      const open = mnav.hidden;
      mnav.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
    });
  }
  const mAcc = document.querySelector('.mnav-acc');
  const mSub = document.getElementById('mnav-sub');
  if (mAcc && mSub) {
    mAcc.addEventListener('click', () => {
      const open = mSub.hidden;
      mSub.hidden = !open;
      mAcc.setAttribute('aria-expanded', String(open));
    });
  }

  // 4. Live Dispatch Status Badge (America/New_York)
  const badges = document.querySelectorAll('[data-live-status]');
  if (badges.length) {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(now);
    const get = (t) => (parts.find(p => p.type === t) || {}).value || '';
    const wd = get('weekday');
    const ymd = get('year') + '-' + get('month') + '-' + get('day');
    const mins = parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10);
    const holidays = { '2026-11-26': 'Thanksgiving', '2026-12-25': 'Christmas', '2027-01-01': "New Year's Day" };
    let officeOpen = false;
    if (!holidays[ymd]) {
      if (['Mon','Tue','Wed','Thu'].includes(wd) && mins >= 480 && mins < 990) officeOpen = true;
      if (wd === 'Fri' && mins >= 480 && mins < 960) officeOpen = true;
    }
    badges.forEach(el => {
      const txt = el.querySelector('.live-txt');
      if (officeOpen) {
        el.classList.remove('emerg');
        if (txt) txt.textContent = 'Office Open · 24/7 Emergency Active';
      } else {
        el.classList.add('emerg');
        if (txt) txt.textContent = holidays[ymd]
          ? 'Holiday Office Closed · 24/7 Emergency On Call'
          : '24/7 Emergency Dispatch Active';
      }
    });
  }

  // 5. Signature Prop: Live Circuit Monitor Carousel
  const cm = document.querySelector('.cm-frame');
  if (cm) {
    const slides = [...cm.querySelectorAll('.cm-slide')];
    const sws = [...cm.querySelectorAll('.cm-sw')];
    const cap = cm.querySelector('.cm-cap');
    const flash = cm.querySelector('.cm-flash');
    let idx = 0, timer = null;
    const go = (n, zap) => {
      idx = (n + slides.length) % slides.length;
      if (zap && flash && !RM) {
        flash.classList.add('zap');
        setTimeout(() => flash.classList.remove('zap'), 130);
      }
      slides.forEach((s, i) => {
        const on = i === idx;
        s.classList.toggle('active', on);
        if (on) {
          const im = s.querySelector('img');
          if (im && im.loading === 'lazy') im.loading = 'eager';
        }
      });
      sws.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
      if (cap && slides[idx]) cap.textContent = slides[idx].dataset.cap || '';
    };
    sws.forEach((b, i) => b.addEventListener('click', () => { go(i, true); reset(); }));
    cm.querySelector('.cm-prev')?.addEventListener('click', () => { go(idx - 1, true); reset(); });
    cm.querySelector('.cm-next')?.addEventListener('click', () => { go(idx + 1, true); reset(); });
    const reset = () => {
      if (timer) clearInterval(timer);
      if (!RM) timer = setInterval(() => { if (!document.hidden) go(idx + 1, true); }, 5200);
    };
    cm.addEventListener('mouseenter', () => timer && clearInterval(timer));
    cm.addEventListener('mouseleave', reset);
    reset();
  }

  // 6. Interactive 6-Circuit Breaker Box (Tabs + Arrow Keys)
  const bpTabs = [...document.querySelectorAll('.bp-btn')];
  const bpPanels = [...document.querySelectorAll('.bp-panel')];
  if (bpTabs.length && bpPanels.length) {
    const pick = (i) => {
      bpTabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      bpPanels.forEach((p, k) => { p.hidden = k !== i; });
    };
    bpTabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (i + 1) % bpTabs.length; pick(n); bpTabs[n].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (i - 1 + bpTabs.length) % bpTabs.length; pick(n); bpTabs[n].focus(); }
      });
    });
  }

  // 7. Scroll Reveals + Exact Load Meter Odometers
  const revs = [...document.querySelectorAll('[data-r]')];
  if (RM) {
    revs.forEach(el => el.classList.add('in'));
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revs.forEach(el => io.observe(el));
  } else {
    revs.forEach(el => el.classList.add('in'));
  }

  const odos = [...document.querySelectorAll('[data-count]')];
  const animateOdo = (el) => {
    const target = el.dataset.count;
    const suffix = el.dataset.suffix || '';
    const num = parseFloat(target);
    if (RM || isNaN(num)) { el.textContent = target + suffix; return; }
    const dec = target.includes('.') ? target.split('.')[1].length : 0;
    const t0 = performance.now(), dur = 900;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - k, 3);
      const val = (num * ease).toFixed(dec);
      el.textContent = (k < 1 ? val : target) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (odos.length && 'IntersectionObserver' in window && !RM) {
    const oio = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { animateOdo(e.target); oio.unobserve(e.target); } });
    }, { threshold: 0.3 });
    odos.forEach(el => oio.observe(el));
  } else {
    odos.forEach(el => { el.textContent = el.dataset.count + (el.dataset.suffix || ''); });
  }

  // 8. Scroll-Drawn Copper Conduit Timeline
  const tlWrap = document.querySelector('.tl-wrap');
  if (tlWrap) {
    const steps = [...tlWrap.querySelectorAll('.tl-step')];
    const updateTl = () => {
      const r = tlWrap.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.72 - r.top) / Math.max(1, r.height)));
      tlWrap.style.setProperty('--tp', p.toFixed(3));
      steps.forEach((s, i) => {
        if (RM || p >= (i / steps.length) * 0.85 || s.getBoundingClientRect().top < vh * 0.8) s.classList.add('lit');
      });
    };
    window.addEventListener('scroll', updateTl, { passive: true });
    updateTl();
  }

  // 9. Ambient Copper Circuit Trace Canvas
  document.querySelectorAll('.trace-canvas').forEach(cv => {
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, running = false, raf = 0;
    const pulses = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 97) % 1000, y: (i * 61) % 600, dir: i % 2, spd: 0.55 + (i % 4) * 0.25, col: i % 3 === 0 ? '#F5B700' : '#38BDF8'
    }));
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth || 1200; h = cv.clientHeight || 600;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(56,189,248,0.08)';
      ctx.lineWidth = 1;
      for (let x = 40; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 40; y < h; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      pulses.forEach(p => {
        if (!RM) {
          if (p.dir === 0) { p.x = (p.x + p.spd) % w; } else { p.y = (p.y + p.spd) % h; }
        }
        const gx = p.dir === 0 ? p.x : Math.round(p.x / 80) * 80 + 40;
        const gy = p.dir === 1 ? p.y : Math.round(p.y / 80) * 80 + 40;
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(gx % w, gy % h, 2.3, 0, Math.PI * 2); ctx.fill();
      });
      if (running && !RM) raf = requestAnimationFrame(draw);
    };
    resize();
    window.addEventListener('resize', resize);
    if (RM) { draw(); } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        running = es[0].isIntersecting;
        if (running) draw(); else cancelAnimationFrame(raf);
      }).observe(cv);
    } else { running = true; draw(); }
  });

  // 10. Interactive Service Call Dispatch Builder (SMS + Mailto + Call)
  const form = document.querySelector('[data-dispatch-form]');
  if (form) {
    const prop = form.querySelector('#d-prop');
    const svc = form.querySelector('#d-svc');
    const urg = form.querySelector('#d-urg');
    const city = form.querySelector('#d-city');
    const notes = form.querySelector('#d-notes');
    const prev = form.querySelector('#d-preview');
    const btnSms = form.querySelector('#d-sms');
    const btnMail = form.querySelector('#d-mail');
    const urlTopic = new URLSearchParams(location.search).get('service');
    if (urlTopic && svc) {
      [...svc.options].forEach(o => { if (o.value.toLowerCase().includes(urlTopic.toLowerCase())) svc.value = o.value; });
    }
    const buildMsg = () => {
      const msg = [
        'Brittania Electric Service Request',
        'Property: ' + (prop?.value || 'Residential'),
        'Service: ' + (svc?.value || 'Electrical Service'),
        'Timing: ' + (urg?.value || 'Free 24-Hour Estimate'),
        'City: ' + (city?.value || 'Fort Myers, FL'),
        notes?.value?.trim() ? 'Details: ' + notes.value.trim() : ''
      ].filter(Boolean).join('\n');
      if (prev) prev.textContent = msg;
      const enc = encodeURIComponent(msg);
      if (btnSms) btnSms.href = 'sms:+12393871524?&body=' + enc;
      if (btnMail) btnMail.href = 'mailto:service@brittaniaelectric.com?subject=' + encodeURIComponent('Service Request — ' + (svc?.value || 'Brittania Electric')) + '&body=' + enc;
    };
    form.addEventListener('input', buildMsg);
    form.addEventListener('change', buildMsg);
    buildMsg();
  }

  // 11. Filterable Gallery + Accessible Lightbox
  const galBtns = [...document.querySelectorAll('.gal-chip')];
  const galItems = [...document.querySelectorAll('.gal-item')];
  if (galBtns.length && galItems.length) {
    galBtns.forEach(b => b.addEventListener('click', () => {
      const cat = b.dataset.cat;
      galBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      galItems.forEach(it => { it.hidden = cat !== 'all' && it.dataset.cat !== cat; });
    }));
  }
  const lbx = document.getElementById('lbx');
  if (lbx && galItems.length) {
    const lbxImg = lbx.querySelector('img');
    const lbxCap = lbx.querySelector('.lbx-cap');
    let vis = [], cur = 0;
    const showLbx = (i) => {
      vis = galItems.filter(it => !it.hidden);
      if (!vis.length) return;
      cur = (i + vis.length) % vis.length;
      const it = vis[cur];
      lbxImg.src = it.dataset.src;
      lbxImg.alt = it.dataset.alt || '';
      if (lbxCap) lbxCap.textContent = it.dataset.cap || '';
      lbx.hidden = false;
    };
    const closeLbx = () => { lbx.hidden = true; lbxImg.removeAttribute('src'); };
    galItems.forEach(it => it.addEventListener('click', () => {
      vis = galItems.filter(x => !x.hidden);
      showLbx(vis.indexOf(it));
    }));
    lbx.querySelector('.lbx-btn')?.addEventListener('click', closeLbx);
    lbx.querySelector('.lbx-prev')?.addEventListener('click', () => showLbx(cur - 1));
    lbx.querySelector('.lbx-next')?.addEventListener('click', () => showLbx(cur + 1));
    lbx.addEventListener('click', (e) => { if (e.target === lbx) closeLbx(); });
    document.addEventListener('keydown', (e) => {
      if (lbx.hidden) return;
      if (e.key === 'Escape') closeLbx();
      if (e.key === 'ArrowLeft') showLbx(cur - 1);
      if (e.key === 'ArrowRight') showLbx(cur + 1);
    });
  }

  // 12. Dismissible RGWebD Preview Pill
  const pill = document.querySelector('.demo-pill');
  if (pill) {
    if (sessionStorage.getItem('rg_pill_off')) pill.remove();
    pill.querySelector('button')?.addEventListener('click', () => {
      sessionStorage.setItem('rg_pill_off', '1');
      pill.remove();
    });
  }
})();
