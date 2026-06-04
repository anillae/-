(function () {
  'use strict';

  const header = document.getElementById('header');
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  const form = document.getElementById('estimate-form');
  const formStatus = document.getElementById('form-status');
  const phoneInput = document.getElementById('phone');
  const successModal = document.getElementById('success-modal');
  const chatToggle = document.getElementById('chat-toggle');
  const chatPanel = document.getElementById('chat-panel');
  const chatClose = document.getElementById('chat-close');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMessages = document.getElementById('chat-messages');
  const chatQuick = document.getElementById('chat-quick');

  let modalTrigger = null;

  // Header shadow on scroll
  function onScroll() {
    header.classList.toggle('header--scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  function closeMenu() {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    nav.classList.remove('is-open');
    if (!isModalOpen() && !isChatOpen()) document.body.style.overflow = '';
  }

  function openMenu() {
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    nav.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  burger.addEventListener('click', function () {
    const isOpen = burger.getAttribute('aria-expanded') === 'true';
    isOpen ? closeMenu() : openMenu();
  });

  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  // ===== Modal =====
  function isModalOpen() {
    return successModal && !successModal.hidden;
  }

  function openModal() {
    if (!successModal) return;
    modalTrigger = document.activeElement;
    successModal.hidden = false;
    successModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const btn = successModal.querySelector('[data-modal-close]');
    if (btn) btn.focus();
  }

  function closeModal() {
    if (!successModal) return;
    successModal.hidden = true;
    successModal.setAttribute('aria-hidden', 'true');
    if (!isChatOpen() && burger.getAttribute('aria-expanded') !== 'true') {
      document.body.style.overflow = '';
    }
    if (modalTrigger && modalTrigger.focus) modalTrigger.focus();
    modalTrigger = null;
  }

  if (successModal) {
    successModal.querySelectorAll('[data-modal-close]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });
  }

  // ===== Support chat =====
  const CHAT_REPLIES = {
    estimate:
      'Для оценки заполните форму на сайте в разделе «Онлайн-оценка» или позвоните 8 (800) 123-45-67. Менеджер назовёт предварительную цену и пригласит в офис.',
    address: 'Наш офис: г. Москва, ул. Примерная, 15. Работаем Пн–Вс с 10:00 до 20:00. Можно приехать без записи.',
    hours: 'Мы на связи Пн–Вс с 9:00 до 21:00 по телефону. Пункт приёма работает с 10:00 до 20:00.',
    price:
      'Цена зависит от модели и состояния. Оставьте заявку на сайте — менеджер перезвонит с предварительной оценкой в течение часа.',
    default:
      'Спасибо за сообщение! Для точного ответа позвоните 8 (800) 123-45-67 или оставьте заявку на оценку в форме на сайте.',
  };

  function isChatOpen() {
    return chatToggle && chatToggle.getAttribute('aria-expanded') === 'true';
  }

  function openChat() {
    chatPanel.hidden = false;
    chatToggle.setAttribute('aria-expanded', 'true');
    chatToggle.setAttribute('aria-label', 'Закрыть чат поддержки');
    chatInput.focus();
  }

  function closeChat() {
    chatPanel.hidden = true;
    chatToggle.setAttribute('aria-expanded', 'false');
    chatToggle.setAttribute('aria-label', 'Открыть чат поддержки');
    if (!isModalOpen() && burger.getAttribute('aria-expanded') !== 'true') {
      document.body.style.overflow = '';
    }
  }

  function appendMessage(text, type) {
    const div = document.createElement('div');
    div.className = 'chat-msg chat-msg--' + type;
    div.innerHTML = '<p></p>';
    div.querySelector('p').textContent = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function botReply(text) {
    setTimeout(function () {
      appendMessage(text, 'bot');
    }, 400);
  }

  function getReplyForMessage(msg) {
    const m = msg.toLowerCase();
    if (/оцен|цен|сколько|стоим|продать|сдать/.test(m)) return CHAT_REPLIES.estimate;
    if (/адрес|где|офис|приехать|находит/.test(m)) return CHAT_REPLIES.address;
    if (/время|час|работа|открыт|график/.test(m)) return CHAT_REPLIES.hours;
    if (/цен|руб|дорого|дешев/.test(m)) return CHAT_REPLIES.price;
    return CHAT_REPLIES.default;
  }

  function sendChatMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    appendMessage(trimmed, 'user');
    botReply(getReplyForMessage(trimmed));
  }

  if (chatToggle) {
    chatToggle.addEventListener('click', function () {
      isChatOpen() ? closeChat() : openChat();
    });
  }
  if (chatClose) chatClose.addEventListener('click', closeChat);

  if (chatForm) {
    chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      sendChatMessage(chatInput.value);
      chatInput.value = '';
    });
  }

  if (chatQuick) {
    chatQuick.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-chat-quick]');
      if (!btn) return;
      const key = btn.getAttribute('data-chat-quick');
      const labels = {
        estimate: 'Как получить оценку техники?',
        address: 'Какой адрес офиса?',
        hours: 'Какое время работы?',
      };
      sendChatMessage(labels[key] || btn.textContent);
      if (!isChatOpen()) openChat();
    });
  }

  // ===== Phone mask =====
  if (phoneInput) {
    phoneInput.addEventListener('input', function (e) {
      let v = e.target.value.replace(/\D/g, '');
      if (v.startsWith('8')) v = '7' + v.slice(1);
      if (!v.startsWith('7') && v.length) v = '7' + v;
      v = v.slice(0, 11);
      let formatted = '';
      if (v.length > 0) formatted = '+7';
      if (v.length > 1) formatted += ' (' + v.slice(1, 4);
      if (v.length >= 4) formatted += ') ' + v.slice(4, 7);
      if (v.length >= 7) formatted += '-' + v.slice(7, 9);
      if (v.length >= 9) formatted += '-' + v.slice(9, 11);
      e.target.value = formatted;
    });
  }

  // ===== Form submit =====
  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      formStatus.textContent = '';
      formStatus.className = 'form__note';

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Отправка…';

      const payload = {
        deviceType: form.deviceType.value,
        model: form.model.value.trim(),
        condition: form.condition.value,
        name: form.name.value.trim(),
        phone: form.phone.value,
      };

      try {
        const res = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(function () {
          return {};
        });

        if (!res.ok) {
          throw new Error(data.error || 'Не удалось отправить заявку');
        }

        form.reset();
        openModal();
      } catch (err) {
        formStatus.textContent =
          err.message ||
          'Ошибка отправки. Запустите сайт через npm start или позвоните нам.';
        formStatus.className = 'form__note form__note--error';
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    });
  }

  // Escape: modal → chat → menu
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (isModalOpen()) {
      closeModal();
      return;
    }
    if (isChatOpen()) {
      closeChat();
      return;
    }
    closeMenu();
  });

  // FAQ: one open at a time
  const faqItems = document.querySelectorAll('.faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });
})();
