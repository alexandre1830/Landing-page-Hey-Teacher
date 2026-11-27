// Formulário "Trabalhe conosco" (candidaturas de professores)
(function () {
  const form = document.getElementById('trabalhe-form');
  if (!form) return;

  // Formulário próprio no Formspree, separado do de alunos (agendar.js)
  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xppdnelv';

  const phoneInput = form.querySelector('#t-whatsapp');
  const descricaoEl = form.querySelector('#t-descricao');
  const errorEl = form.querySelector('.form-status-error');
  const successEl = document.querySelector('.form-success');
  const submitBtn = form.querySelector('button[type="submit"]');

  // Telefone: aceita formato internacional, só limpa caracteres estranhos
  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value
      .replace(/[^\d+\s()\-]/g, '')
      .replace(/(?!^)\+/g, '')
      .slice(0, 24);
  });

  // Contador da descrição
  const charCountEl = form.querySelector('[data-char-count]');
  const max = parseInt(descricaoEl.getAttribute('maxlength'), 10) || 1500;
  const updateCount = () => {
    charCountEl.textContent = descricaoEl.value.length;
    charCountEl.parentElement.classList.toggle('is-near-limit', descricaoEl.value.length >= max * 0.9);
  };
  descricaoEl.addEventListener('input', updateCount);
  updateCount();

  // Erros inline
  const showError = (name, msg, el) => {
    const s = form.querySelector('[data-error-for="' + name + '"]');
    if (s) { s.textContent = msg; s.hidden = false; }
    if (el) el.setAttribute('aria-invalid', 'true');
  };
  const clearError = (name, el) => {
    const s = form.querySelector('[data-error-for="' + name + '"]');
    if (s) { s.textContent = ''; s.hidden = true; }
    if (el) el.removeAttribute('aria-invalid');
  };

  const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  const validate = () => {
    let first = null;
    const mark = (ok, name, msg, el) => {
      if (ok) { clearError(name, el); return; }
      showError(name, msg, el);
      first = first || el;
    };
    const nome = form.querySelector('#t-nome');
    mark(nome.value.trim().length >= 3, 'nome', 'Informe seu nome completo.', nome);

    const email = form.querySelector('#t-email');
    const ev = email.value.trim();
    mark(!!ev && isValidEmail(ev), 'email', ev ? 'Esse e-mail não parece válido.' : 'Informe seu e-mail.', email);

    const digits = phoneInput.value.replace(/\D/g, '');
    mark(digits.length >= 8 && digits.length <= 15, 'whatsapp',
      digits ? 'Número incompleto. Se for de fora do Brasil, inclua o código do país (ex.: +44).' : 'Informe seu WhatsApp.', phoneInput);

    const nivel = form.querySelector('#t-nivel');
    mark(!!nivel.value, 'nivel_ingles', 'Escolha seu nível de inglês.', nivel);

    const exp = form.querySelector('#t-experiencia');
    mark(!!exp.value, 'experiencia', 'Escolha seu tempo de experiência.', exp);

    mark(descricaoEl.value.trim().length >= 30, 'descricao', 'Conte um pouco mais sobre você (pelo menos algumas frases).', descricaoEl);

    const lgpd = form.querySelector('input[name="consent_lgpd"]');
    mark(lgpd.checked, 'consent_lgpd', 'Preciso da sua autorização para usar os dados nesta seleção.', lgpd);

    return first;
  };

  // Limpa o erro ao corrigir
  [['#t-nome', 'nome'], ['#t-email', 'email'], ['#t-whatsapp', 'whatsapp'], ['#t-nivel', 'nivel_ingles'],
   ['#t-experiencia', 'experiencia'], ['#t-descricao', 'descricao'], ['input[name="consent_lgpd"]', 'consent_lgpd']]
    .forEach(([sel, name]) => {
      const el = form.querySelector(sel);
      el.addEventListener('input', () => clearError(name, el));
      el.addEventListener('change', () => clearError(name, el));
    });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const first = validate();
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      first.focus({ preventScroll: true });
      return;
    }

    const data = new FormData(form);
    if (data.get('_gotcha')) { // honeypot: bot
      form.hidden = true;
      successEl.hidden = false;
      return;
    }
    data.append('_subject', 'Candidatura de professor: ' + data.get('nome'));

    form.classList.add('is-submitting');
    submitBtn.disabled = true;
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'candidatura_professor', { experiencia: data.get('experiencia') || '' });
      }
      form.hidden = true;
      successEl.hidden = false;
      successEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      errorEl.hidden = false;
      errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      form.classList.remove('is-submitting');
      submitBtn.disabled = false;
    }
  });
})();
