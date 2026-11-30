// Progressive enhancement: the page is fully readable without this file.
// (The `js` class on <html> is set inline in index.html so reveals don't flash.)

/* ===== Header border once the page scrolls ===== */
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ===== Reveal sections as they enter the viewport ===== */
const revealer = new IntersectionObserver((entries) => {
    for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        revealer.unobserve(e.target);
    }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));

/* ===== Highlight the nav link for the section in view ===== */
const navLinks = new Map([...document.querySelectorAll('.nav a')].map((a) => [a.hash.slice(1), a]));
const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
        if (!e.isIntersecting) continue;
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        navLinks.get(e.target.id)?.setAttribute('aria-current', 'true');
    }
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
spy.observe(document.getElementById('top')); // back at the hero: clears the highlight

/* ===== Live Chennai clock ===== */
const clock = document.getElementById('clock');
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
const tick = () => { clock.textContent = `${timeFmt.format(new Date()).toUpperCase()} IST`; };
tick();
setInterval(tick, 15000);

/* ===== Cursor spotlight on cards and widgets ===== */
document.querySelectorAll('.spot').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
});

/* ===== Tech marquee pause (WCAG 2.2.2) ===== */
const marquee = document.getElementById('marquee');
const marqueeBtn = document.querySelector('.marquee-toggle');
marqueeBtn.addEventListener('click', () => {
    const paused = marquee.classList.toggle('paused');
    marqueeBtn.setAttribute('aria-pressed', paused);
    marqueeBtn.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} tech stack animation`);
});

/* ===== Project filter by tag ===== */
const chips = [...document.querySelectorAll('.filter button')];
const projects = [...document.querySelectorAll('[data-tags]')];
const filterStatus = document.getElementById('filter-status');
const matches = (el, tag) => tag === 'all' || el.dataset.tags.split(' ').includes(tag);

chips.forEach((chip) => {
    const tag = chip.dataset.filter;
    chip.querySelector('.count').textContent = projects.filter((p) => matches(p, tag)).length;

    chip.addEventListener('click', () => {
        chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
        let shown = 0;
        projects.forEach((p) => {
            const on = matches(p, tag);
            p.hidden = !on;
            if (!on) return;
            shown++;
            p.classList.add('in'); // un-hiding replays the CSS reveal animation
        });
        document.querySelectorAll('[data-group]').forEach((g) => { g.hidden = !g.querySelector('[data-tags]:not([hidden])'); });
        filterStatus.textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}`;
    });
});

/* ===== Contact form ===== */
// shortcut: with no endpoint the form opens the visitor's email app (static hosting has no backend).
// To send straight from the page, create a free form at formspree.io and paste its URL here.
const FORM_ENDPOINT = '';
const TO_EMAIL = 'semonraja4@gmail.com';

const form = document.getElementById('contact-form');
const rules = {
    name: (v) => v.trim().length >= 2 || 'Enter your name.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter an email address like name@example.com.',
    message: (v) => v.trim().length >= 20 || 'Write at least 20 characters so I know how to help.',
};

const validate = (input) => {
    const res = rules[input.name](input.value);
    const msg = res === true ? '' : res;
    document.getElementById(`${input.name}-error`).textContent = msg;
    input.setAttribute('aria-invalid', Boolean(msg));
    return msg;
};

Object.keys(rules).forEach((name) => {
    const input = form.elements[name];
    input.addEventListener('blur', () => { if (input.value) validate(input); });
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validate(input); });
});

const message = form.elements.message;
const counter = document.getElementById('message-count');
const updateCount = () => { counter.textContent = `${message.value.length} / ${message.maxLength}`; };
message.addEventListener('input', updateCount);

const summary = document.getElementById('form-summary');
const result = document.getElementById('form-result');
const submitBtn = form.querySelector('[type="submit"]');
const showResult = (kind, text) => { result.className = `form-result ${kind}`; result.textContent = text; };

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errors = Object.keys(rules)
        .map((name) => [name, validate(form.elements[name])])
        .filter(([, msg]) => msg);

    if (errors.length) {
        // messages come from `rules` above, never from user input
        summary.querySelector('ul').innerHTML = errors.map(([name, msg]) => `<li><a href="#${name}">${msg}</a></li>`).join('');
        summary.hidden = false;
        summary.focus();
        return;
    }
    summary.hidden = true;

    const data = Object.fromEntries(new FormData(form));
    const label = submitBtn.firstChild;
    submitBtn.disabled = true;
    label.textContent = 'Sending… ';

    try {
        if (FORM_ENDPOINT) {
            const res = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            form.reset();
            updateCount();
            showResult('ok', 'Thanks! Your message was sent. I\'ll reply by email.');
        } else {
            const subject = `${data.reason}: message from ${data.name}`;
            const body = `${data.message}\n\n${data.name}\n${data.email}`;
            location.href = `mailto:${TO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            showResult('ok', `Your email app should open with the message ready. Press send there. If nothing opened, write to ${TO_EMAIL}.`);
        }
    } catch {
        showResult('err', `Your message couldn't be sent. Try again, or email ${TO_EMAIL} directly.`);
    } finally {
        submitBtn.disabled = false;
        label.textContent = 'Send message ';
    }
});
