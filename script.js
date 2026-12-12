/* =========================================================
   Vellmx — script.js (vanilla JS, no dependencies)
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var CONTACT = 'hello@vellmx.com';
  var reduceMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  /* ---------- Footer year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Navbar: scrolled state + mobile menu ---------- */
  var nav = $('#nav');
  var navToggle = $('#navToggle');
  var navLinks = $('#navLinks');

  function toggleMobileCta() {
    var mobileCta = $('#mobileCta');
    var hero = $('#top');
    var book = $('#book');
    if (!mobileCta || !hero || !book) return;
    var pastHero = hero.getBoundingClientRect().bottom < 120;
    var bookRect = book.getBoundingClientRect();
    var bookInView = bookRect.bottom > 0 && bookRect.top < window.innerHeight;
    mobileCta.classList.toggle('is-visible', pastHero && !bookInView);
  }

  function onScroll() {
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 12);
    toggleMobileCta();
  }

  function setMenu(open) {
    if (!navLinks || !navToggle) return;
    navLinks.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', navLinks).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 960) setMenu(false);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Smooth scroll fallback ---------- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var href = a.getAttribute('href');
      if (!href || href.length < 2) return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - 68;
      window.scrollTo({ top: href === '#top' ? 0 : top, behavior: reduceMotion() ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', href);
    });
  });

  /* ---------- Industry tabs ---------- */
  var sw = $('.switch');
  var tabs = $$('.switch__btn');
  var panels = { legal: $('#panel-legal'), cre: $('#panel-cre') };

  function activateTab(key, focus) {
    if (!sw) return;
    tabs.forEach(function (t) {
      var on = t.dataset.tab === key;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    sw.setAttribute('data-active', key);
    Object.keys(panels).forEach(function (k) {
      var p = panels[k];
      if (!p) return;
      if (k === key) {
        p.hidden = false;
        p.classList.remove('is-active');
        void p.offsetWidth; // restart animation
        p.classList.add('is-active');
      } else {
        p.hidden = true;
        p.classList.remove('is-active');
      }
    });
  }

  if (sw && tabs.length) {
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activateTab(t.dataset.tab); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
          activateTab(next.dataset.tab, true);
        }
      });
    });
    sw.setAttribute('data-active', 'legal');
  }

  /* ---------- FAQ accordion ---------- */
  var faqButtons = $$('.faq__q');
  if (faqButtons.length) {
    faqButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq__item');
        if (!item) return;
        var open = btn.getAttribute('aria-expanded') === 'true';
        faqButtons.forEach(function (b) {
          b.setAttribute('aria-expanded', 'false');
          var it = b.closest('.faq__item');
          if (it) it.classList.remove('is-open');
        });
        if (!open) {
          btn.setAttribute('aria-expanded', 'true');
          item.classList.add('is-open');
        }
      });
    });
    // open first by default
    var firstItem = faqButtons[0].closest('.faq__item');
    faqButtons[0].setAttribute('aria-expanded', 'true');
    if (firstItem) firstItem.classList.add('is-open');
  }

  /* ---------- ROI calculator ---------- */
  var roi = {
    people: $('#roiPeople'), hours: $('#roiHours'), rate: $('#roiRate'),
    peopleOut: $('#roiPeopleOut'), hoursOut: $('#roiHoursOut'), rateOut: $('#roiRateOut'),
    cost: $('#roiCost'), back: $('#roiHrsBack')
  };
  var fmtUSD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var fmtNum = new Intl.NumberFormat('en-US');

  function paintRange(el) {
    if (!el) return;
    var min = +el.min, max = +el.max, val = +el.value;
    var p = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty('--p', p + '%');
  }

  function calc() {
    if (!roi.people || !roi.hours || !roi.rate) return;
    var p = +roi.people.value, h = +roi.hours.value, r = +roi.rate.value;
    var WEEKS = 48, AUTOMATABLE = 0.7;
    if (roi.peopleOut) roi.peopleOut.textContent = String(p);
    if (roi.hoursOut) roi.hoursOut.textContent = String(h);
    if (roi.rateOut) roi.rateOut.textContent = fmtUSD.format(r);
    if (roi.cost) roi.cost.textContent = fmtUSD.format(p * h * r * WEEKS);
    if (roi.back) roi.back.textContent = fmtNum.format(Math.round(p * h * WEEKS * AUTOMATABLE));
    [roi.people, roi.hours, roi.rate].forEach(paintRange);
  }

  if (roi.people && roi.hours && roi.rate) {
    [roi.people, roi.hours, roi.rate].forEach(function (el) {
      el.addEventListener('input', calc);
    });
    calc();
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = $$('.reveal');
  if (reveals.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ---------- Audit form ---------- */
  var form = $('#auditForm');
  var success = $('#formSuccess');
  var submitBtn = $('#submitBtn');

  if (!form || !success || !submitBtn) return;

  var rules = {
    name: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your full name.'; },
    email: function (v) {
      if (!v.trim()) return 'Please enter your work email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'That email address doesn\u2019t look right.';
      return '';
    },
    company: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your firm or brokerage name.'; },
    industry: function (v) { return v ? '' : 'Please choose your industry.'; },
    bottleneck: function (v) { return v.trim().length >= 10 ? '' : 'A sentence or two helps us prepare (10+ characters).'; }
  };

  function setError(name, msg) {
    var el = form.elements[name];
    if (!el) return;
    var field = el.closest('.field');
    var out = $('[data-err-for="' + name + '"]', form);
    if (field) field.classList.toggle('has-error', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (out) out.textContent = msg;
  }

  function validateField(name) {
    var el = form.elements[name];
    if (!el || !rules[name]) return true;
    var msg = rules[name](el.value);
    setError(name, msg);
    return !msg;
  }

  Object.keys(rules).forEach(function (name) {
    var el = form.elements[name];
    if (!el) return;
    el.addEventListener('blur', function () {
      if (el.value !== '' || el.dataset.touched) validateField(name);
      el.dataset.touched = '1';
    });
    el.addEventListener('input', function () {
      var field = el.closest('.field');
      if (field && field.classList.contains('has-error')) validateField(name);
    });
    el.addEventListener('change', function () {
      var field = el.closest('.field');
      if (field && field.classList.contains('has-error')) validateField(name);
    });
  });

  function buildMailto(data) {
    var body = [
      'Name: ' + data.name,
      'Work email: ' + data.email,
      'Firm / Brokerage: ' + data.company,
      'Industry: ' + data.industry,
      '',
      'Biggest bottleneck:',
      data.bottleneck
    ].join('\n');
    return 'mailto:' + CONTACT
      + '?subject=' + encodeURIComponent('Workflow Audit Request \u2014 ' + data.company)
      + '&body=' + encodeURIComponent(body);
  }

  function setLoading(loading) {
    submitBtn.classList.toggle('is-loading', !!loading);
    if (loading) submitBtn.setAttribute('aria-busy', 'true');
    else submitBtn.removeAttribute('aria-busy');
  }

  /**
   * @param {object} data
   * @param {boolean} viaMail  true when we fell back to opening the user's mail client
   * @param {boolean} delivered true when the request reached a backend
   */
  function showSuccess(data, viaMail, delivered) {
    setLoading(false);

    var first = (data.name || '').split(' ')[0];
    var nameEl = $('#successName');
    var emailEl = $('#successEmail');
    var titleEl = $('#successTitle');
    var bodyEl = $('#successBody');
    var note = $('#successMailNote');
    var link = $('#successMailLink');

    if (nameEl) nameEl.textContent = first ? ', ' + first : '';
    if (emailEl) emailEl.textContent = data.email || 'your inbox';

    // Honest messaging: only say "request received" when it truly was.
    if (delivered) {
      if (titleEl) titleEl.innerHTML = 'Request received. Thank you<span id="successName"></span>.';
      if (bodyEl) bodyEl.innerHTML = 'We\u2019ll review what you\u2019ve shared and reply to <strong id="successEmail"></strong> within one business day with a few times for your 20-minute audit.';
      // re-apply dynamic bits after innerHTML reset
      var newName = $('#successName');
      var newEmail = $('#successEmail');
      if (newName) newName.textContent = first ? ', ' + first : '';
      if (newEmail) newEmail.textContent = data.email || 'your inbox';
    } else {
      if (titleEl) titleEl.textContent = 'One more step to send your request.';
      if (bodyEl) bodyEl.innerHTML = 'Your email app should have opened with your request pre-filled and addressed to <strong>' + CONTACT + '</strong>. Send that message and we\u2019ll reply within one business day.';
    }

    if (note) note.hidden = !viaMail;
    if (viaMail && link) link.setAttribute('href', buildMailto(data));

    form.hidden = true;
    success.hidden = false;
    try { success.focus({ preventScroll: true }); } catch (e) { success.focus(); }

    var wrap = success.closest('.form-wrap');
    if (wrap) {
      var top = wrap.getBoundingClientRect().top + window.pageYOffset - 100;
      if (Math.abs(window.pageYOffset - top) > 200) {
        window.scrollTo({ top: top, behavior: reduceMotion() ? 'auto' : 'smooth' });
      }
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // honeypot — silently succeed for bots, don't fire mailto
    var hp = form.elements['website'];
    if (hp && hp.value) {
      showSuccess({ name: '', email: '' }, false, true);
      return;
    }

    var firstBad = null;
    Object.keys(rules).forEach(function (name) {
      if (!validateField(name) && !firstBad) firstBad = form.elements[name];
    });
    if (firstBad) {
      try { firstBad.focus(); } catch (err) { /* noop */ }
      return;
    }

    var data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      company: form.elements.company.value.trim(),
      industry: form.elements.industry.value,
      bottleneck: form.elements.bottleneck.value.trim(),
      source: 'vellmx.com',
      submittedAt: new Date().toISOString()
    };

    setLoading(true);

    var endpoint = form.getAttribute('data-endpoint');

    if (endpoint) {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('Bad response ' + res.status);
        showSuccess(data, false, true);
      }).catch(function () {
        // graceful fallback so a lead is never silently lost
        var mailto = buildMailto(data);
        showSuccess(data, true, false);
        window.location.href = mailto;
      });
    } else {
      // No endpoint configured — open the user's mail client
      var mailto = buildMailto(data);
      setTimeout(function () {
        showSuccess(data, true, false);
        window.location.href = mailto;
      }, 500);
    }
  });

  var resetBtn = $('#formReset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      form.reset();
      Object.keys(rules).forEach(function (n) { setError(n, ''); });
      Object.keys(rules).forEach(function (n) {
        if (form.elements[n]) delete form.elements[n].dataset.touched;
      });
      success.hidden = true;
      form.hidden = false;
      if (form.elements.name) form.elements.name.focus();
    });
  }
})();