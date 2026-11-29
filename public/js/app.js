/**
 * Eduquest Educational Chatbot - Frontend Client Application (Marco 4D)
 * Integrates dual-agent architecture: Agente Tutor Adaptativo & Agente Evaluador Adaptativo.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const chatMessages = document.getElementById('chatMessages');
  const welcomeBanner = document.getElementById('welcomeBanner');
  const typingIndicator = document.getElementById('typingIndicator');
  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const btnSend = document.getElementById('btnSend');
  const btnIconNormal = btnSend.querySelector('.btn-icon-normal');
  const btnIconLoading = btnSend.querySelector('.btn-icon-loading');
  const charCount = document.getElementById('charCount');
  const btnClearChat = document.getElementById('btnClearChat');
  const btnSidebarNewChat = document.getElementById('btnSidebarNewChat');
  const btnConfirmClear = document.getElementById('btnConfirmClear');
  const notificationToastEl = document.getElementById('notificationToast');
  const toastMessage = document.getElementById('toastMessage');
  const toastIcon = document.getElementById('toastIcon');

  // Agent Switching Elements
  const cardAgentTutor = document.getElementById('cardAgentTutor');
  const cardAgentEvaluator = document.getElementById('cardAgentEvaluator');
  const headerBrandIcon = document.getElementById('headerBrandIcon');
  const headerAgentBadge = document.getElementById('headerAgentBadge');
  const headerAgentSubtitle = document.getElementById('headerAgentSubtitle');
  const welcomeIcon = document.getElementById('welcomeIcon');
  const welcomeTitle = document.getElementById('welcomeTitle');
  const welcomeText = document.getElementById('welcomeText');
  const starterChipsGrid = document.getElementById('starterChipsGrid');
  const composerAgentDisclaimer = document.getElementById('composerAgentDisclaimer');
  const typingAvatarIcon = document.getElementById('typingAvatarIcon');
  const typingLabel = document.getElementById('typingLabel');

  // Bootstrap Modal and Toast instances
  const confirmClearModal = new bootstrap.Modal(document.getElementById('confirmClearModal'));
  const notificationToast = new bootstrap.Toast(notificationToastEl, { delay: 4000 });
  const offcanvasEl = document.getElementById('agentMenuOffcanvas');
  let offcanvasInstance = null;
  if (offcanvasEl && window.bootstrap) {
    offcanvasInstance = bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);
  }

  // Conversation & Agent State
  const STORAGE_KEY_PREFIX = 'eduquest_chat_history_';
  let currentAgent = localStorage.getItem('eduquest_selected_agent') || 'tutor'; // 'tutor' or 'evaluator'
  let conversationHistory = [];
  let isProcessing = false;

  // Agent Configurations & Themes
  const AGENT_CONFIGS = {
    tutor: {
      name: 'Agente Tutor',
      roleTitle: 'Guía Eduquest',
      subtitle: 'Mentor socrático en Programación e Informática',
      badgeClass: 'badge-ai-version',
      iconClass: 'bi-mortarboard-fill',
      disclaimer: 'Modo: Agente Tutor (Andamiaje pedagógico y preguntas guía).',
      placeholder: 'Escribe tu consulta sobre cualquier lenguaje, algoritmo o concepto de informática...',
      welcomeTitle: '¡Hola! Soy tu Agente Tutor',
      welcomeText: 'Estoy aquí para acompañarte en tu aprendizaje de programación, software, algoritmos, bases de datos e informática. Pregúntame sobre tus dudas de código y razonemos juntos.',
      typingText: 'El Agente Tutor está preparando una pista pedagógica...',
      chips: [
        {
          text: 'Python: Listas y bucles for',
          icon: 'bi-filetype-py',
          prompt: '¿Cómo funciona la comprensión de listas en Python comparada con un bucle for tradicional?'
        },
        {
          text: 'Algoritmos y complejidad Big-O',
          icon: 'bi-diagram-3',
          prompt: '¿Podrías explicarme con una analogía cotidiana qué significa que un algoritmo sea O(n) vs O(log n)?'
        },
        {
          text: 'Bases de datos: Relaciones SQL',
          icon: 'bi-database',
          prompt: '¿Cuál es la diferencia entre un INNER JOIN y un LEFT JOIN en SQL con un ejemplo simple?'
        }
      ]
    },
    evaluator: {
      name: 'Agente Evaluador',
      roleTitle: 'Revisor Eduquest',
      subtitle: 'Evaluación formativa de código y tests interactivos',
      badgeClass: 'badge bg-success text-white',
      iconClass: 'bi-clipboard2-check-fill',
      disclaimer: 'Modo: Agente Evaluador (Rúbrica analítica y mini-tests diagnósticos).',
      placeholder: 'Pega tu código para evaluar o pide un test (ej. "Hazme un test de Python")...',
      welcomeTitle: '¡Hola! Soy tu Agente Evaluador',
      welcomeText: 'Puedo evaluar tus entregas de código en cualquier lenguaje con una rúbrica formativa o crearte tests interactivos dinámicos para medir tu comprensión técnica.',
      typingText: 'El Agente Evaluador está procesando la evaluación...',
      chips: [
        {
          text: '📝 Test: Fundamentos de Python',
          icon: 'bi-filetype-py',
          prompt: 'Hazme un test interactivo de 3 preguntas prácticas sobre estructuras de datos y funciones en Python.'
        },
        {
          text: '📝 Test: JavaScript y Lógica del DOM',
          icon: 'bi-filetype-js',
          prompt: 'Hazme un test interactivo sobre manipulación del DOM, funciones flecha y eventos en JavaScript.'
        },
        {
          text: '🔍 Evaluar entrega de código (Cualquier Lenguaje)',
          icon: 'bi-code-square',
          prompt: 'Hola Revisor, evalúa este algoritmo en Python para verificar si es óptimo y cumple buenas prácticas:\n\ndef encontrar_maximo(numeros):\n    maximo = numeros[0]\n    for n in numeros:\n        if n > maximo:\n            maximo = n\n    return maximo'
        }
      ]
    }
  };

  // Configure marked.js for safe and styled educational output
  if (window.marked) {
    marked.setOptions({
      breaks: true,
      gfm: true,
      highlight: function (code, lang) {
        if (window.hljs && lang && hljs.getLanguage(lang)) {
          try {
            return hljs.highlight(code, { language: lang }).value;
          } catch (e) {
            console.error('Highlight error:', e);
          }
        }
        return code;
      }
    });
  }

  // =========================================================================
  // Agent Switching
  // =========================================================================

  function setAgent(agentKey, reloadHistory = true) {
    if (!AGENT_CONFIGS[agentKey]) agentKey = 'tutor';
    currentAgent = agentKey;
    localStorage.setItem('eduquest_selected_agent', currentAgent);

    const cfg = AGENT_CONFIGS[currentAgent];

    // Update Header UI
    if (headerAgentBadge) {
      headerAgentBadge.textContent = cfg.name;
      headerAgentBadge.className = `badge ${currentAgent === 'evaluator' ? 'bg-success text-white' : 'badge-ai-version'}`;
    }
    if (headerAgentSubtitle) headerAgentSubtitle.textContent = cfg.subtitle;
    if (headerBrandIcon) headerBrandIcon.className = `bi ${cfg.iconClass}`;

    // Update Welcome Banner
    if (welcomeIcon) welcomeIcon.className = `bi ${cfg.iconClass}`;
    if (welcomeTitle) welcomeTitle.textContent = cfg.welcomeTitle;
    if (welcomeText) welcomeText.textContent = cfg.welcomeText;
    if (typingAvatarIcon) typingAvatarIcon.className = `bi ${cfg.iconClass}`;
    if (typingLabel) typingLabel.textContent = cfg.typingText;

    // Update Starter Chips
    if (starterChipsGrid) {
      starterChipsGrid.innerHTML = '';
      cfg.chips.forEach(chip => {
        const btn = document.createElement('button');
        btn.className = 'suggestion-chip';
        btn.setAttribute('data-prompt', chip.prompt);
        btn.innerHTML = `
          <span class="chip-icon"><i class="bi ${chip.icon}"></i></span>
          <span class="chip-text">${escapeHtml(chip.text)}</span>
        `;
        btn.addEventListener('click', () => handleSendMessage(chip.prompt));
        starterChipsGrid.appendChild(btn);
      });
    }

    // Update Composer UI
    if (messageInput) messageInput.placeholder = cfg.placeholder;

    // Update Offcanvas Active States
    if (cardAgentTutor && cardAgentEvaluator) {
      if (currentAgent === 'tutor') {
        cardAgentTutor.classList.add('active');
        cardAgentEvaluator.classList.remove('active');
        const tutorPill = cardAgentTutor.querySelector('.agent-status-pill');
        const evalPill = cardAgentEvaluator.querySelector('.agent-status-pill');
        if (tutorPill) tutorPill.classList.remove('d-none');
        if (evalPill) evalPill.classList.add('d-none');
      } else {
        cardAgentEvaluator.classList.add('active');
        cardAgentTutor.classList.remove('active');
        const tutorPill = cardAgentTutor.querySelector('.agent-status-pill');
        const evalPill = cardAgentEvaluator.querySelector('.agent-status-pill');
        if (evalPill) evalPill.classList.remove('d-none');
        if (tutorPill) tutorPill.classList.add('d-none');
      }
    }

    // Update Header Quick Switcher Tabs
    const btnTabTutor = document.getElementById('btnTabTutor');
    const btnTabEvaluator = document.getElementById('btnTabEvaluator');
    if (btnTabTutor && btnTabEvaluator) {
      if (currentAgent === 'tutor') {
        btnTabTutor.className = 'btn btn-sm btn-agent-tab active';
        btnTabEvaluator.className = 'btn btn-sm btn-agent-tab';
      } else {
        btnTabTutor.className = 'btn btn-sm btn-agent-tab';
        btnTabEvaluator.className = 'btn btn-sm btn-agent-tab active-evaluator';
      }
    }

    // Update Modal Selectors
    const checkModalTutor = document.getElementById('checkModalTutor');
    const checkModalEvaluator = document.getElementById('checkModalEvaluator');
    const btnModalSelectTutor = document.getElementById('btnModalSelectTutor');
    const btnModalSelectEvaluator = document.getElementById('btnModalSelectEvaluator');
    if (checkModalTutor && checkModalEvaluator) {
      if (currentAgent === 'tutor') {
        checkModalTutor.classList.remove('d-none');
        checkModalEvaluator.classList.add('d-none');
        if (btnModalSelectTutor) btnModalSelectTutor.classList.add('active');
        if (btnModalSelectEvaluator) btnModalSelectEvaluator.classList.remove('active');
      } else {
        checkModalTutor.classList.add('d-none');
        checkModalEvaluator.classList.remove('d-none');
        if (btnModalSelectEvaluator) btnModalSelectEvaluator.classList.add('active');
        if (btnModalSelectTutor) btnModalSelectTutor.classList.remove('active');
      }
    }

    if (reloadHistory) {
      loadConversation();
    }
  }

  // =========================================================================
  // Initialization & LocalStorage Management
  // =========================================================================

  function getStorageKey() {
    return `${STORAGE_KEY_PREFIX}${currentAgent}_v2`;
  }

  function loadConversation() {
    // Clear currently rendered message rows
    const rows = chatMessages.querySelectorAll('.message-row:not(#typingIndicator)');
    rows.forEach(r => r.remove());

    try {
      const stored = localStorage.getItem(getStorageKey());
      if (stored) {
        conversationHistory = JSON.parse(stored);
        if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
          if (welcomeBanner) welcomeBanner.classList.add('d-none');
          conversationHistory.forEach(item => {
            renderMessage(item.role, item.text, item.timestamp, false);
          });
          scrollToBottom(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Could not parse stored conversation:', err);
      conversationHistory = [];
    }

    // If no history, show welcome banner
    if (welcomeBanner) welcomeBanner.classList.remove('d-none');
  }

  function saveConversation() {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(conversationHistory));
    } catch (err) {
      console.error('Failed to save conversation in localStorage:', err);
    }
  }

  function clearConversation() {
    conversationHistory = [];
    localStorage.removeItem(getStorageKey());

    const rows = chatMessages.querySelectorAll('.message-row:not(#typingIndicator)');
    rows.forEach(r => r.remove());

    if (welcomeBanner) welcomeBanner.classList.remove('d-none');
    showToast(`Conversación de ${AGENT_CONFIGS[currentAgent].name} reiniciada.`, 'info');
  }

  // =========================================================================
  // UI Rendering & Formatting
  // =========================================================================

  function formatTime(dateObj = new Date()) {
    return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // =========================================================================
  // Dynamic Quiz Component Parser & Renderer
  // =========================================================================

  function parseAndRenderQuiz(markdownText, containerEl) {
    const quizRegex = /```quiz\s*([\s\S]*?)\s*```/;
    const match = markdownText.match(quizRegex);

    if (!match) {
      // Normal markdown rendering
      let parsed = window.marked ? marked.parse(markdownText) : escapeHtml(markdownText).replace(/\n/g, '<br>');
      containerEl.innerHTML = parsed;
      return;
    }

    const beforeText = markdownText.slice(0, match.index).trim();
    const afterText = markdownText.slice(match.index + match[0].length).trim();
    const quizJsonRaw = match[1];

    let quizData = null;
    try {
      quizData = JSON.parse(quizJsonRaw);
    } catch (e) {
      console.warn('Error parsing quiz JSON:', e);
      // Fallback: render raw code block if JSON fails
      containerEl.innerHTML = window.marked ? marked.parse(markdownText) : escapeHtml(markdownText);
      return;
    }

    let html = '';
    if (beforeText) {
      html += `<div class="mb-3">${window.marked ? marked.parse(beforeText) : escapeHtml(beforeText)}</div>`;
    }

    containerEl.innerHTML = html;

    // Build and attach the interactive Quiz Widget
    const quizCard = createInteractiveQuizElement(quizData);
    containerEl.appendChild(quizCard);

    if (afterText) {
      const afterDiv = document.createElement('div');
      afterDiv.className = 'mt-3';
      afterDiv.innerHTML = window.marked ? marked.parse(afterText) : escapeHtml(afterText);
      containerEl.appendChild(afterDiv);
    }
  }

  function createInteractiveQuizElement(quiz) {
    const card = document.createElement('div');
    card.className = 'dynamic-quiz-card';

    const questions = quiz.questions || [];
    let currentIndex = 0;
    let scoreCorrect = 0;
    let scoreWrong = 0;
    let answeredQuestions = {};

    function renderCurrentQuestion() {
      if (currentIndex >= questions.length) {
        renderQuizSummary();
        return;
      }

      const q = questions[currentIndex];
      const progressPercent = Math.round(((currentIndex) / questions.length) * 100);

      card.innerHTML = `
        <div class="quiz-header">
          <div class="quiz-title-wrapper">
            <span class="quiz-badge">Quiz Interactivo</span>
            <h6 class="quiz-main-title">${escapeHtml(quiz.title || 'Evaluación Diagnóstica')}</h6>
          </div>
          <div class="quiz-score-pill">
            <span class="text-secondary me-1">Pregunta ${currentIndex + 1}/${questions.length}</span>
            <span class="score-wrong"><i class="bi bi-x"></i> ${scoreWrong}</span>
            <span class="score-correct"><i class="bi bi-check"></i> ${scoreCorrect}</span>
          </div>
        </div>

        <div class="quiz-progress-track">
          <div class="quiz-progress-bar" style="width: ${progressPercent}%;"></div>
        </div>

        <div class="quiz-body">
          <div class="quiz-step-info">Pregunta ${currentIndex + 1} de ${questions.length}</div>
          <div class="quiz-question-text">${escapeHtml(q.question)}</div>

          ${q.code ? `<pre class="quiz-code-snippet"><code>${escapeHtml(q.code)}</code></pre>` : ''}

          <div class="quiz-options-list" id="quizOptionsList">
            ${q.options.map((opt, idx) => `
              <button class="quiz-option-btn" data-index="${idx}">
                <span>${escapeHtml(opt)}</span>
                <i class="bi bi-circle option-status-icon text-secondary"></i>
              </button>
            `).join('')}
          </div>

          <div id="quizHintBox" class="quiz-hint-box d-none">
            <i class="bi bi-lightbulb-fill me-1"></i>
            <span>${escapeHtml(q.hint || 'Revisa con cuidado la sintaxis de las etiquetas y selectores.')}</span>
          </div>

          <div id="quizExplanationBox" class="quiz-explanation-box d-none"></div>
        </div>

        <div class="quiz-footer">
          <button class="btn-quiz-hint" id="btnQuizHint">
            <i class="bi bi-lightbulb"></i> Ver pista
          </button>
          <button class="btn-quiz-next" id="btnQuizNext" disabled>
            <span>${currentIndex === questions.length - 1 ? 'Ver Resultado' : 'Siguiente'}</span>
            <i class="bi bi-arrow-right"></i>
          </button>
        </div>
      `;

      // Event listeners for current question
      const optionButtons = card.querySelectorAll('.quiz-option-btn');
      const nextBtn = card.querySelector('#btnQuizNext');
      const hintBtn = card.querySelector('#btnQuizHint');
      const hintBox = card.querySelector('#quizHintBox');
      const explanationBox = card.querySelector('#quizExplanationBox');

      hintBtn.addEventListener('click', () => {
        hintBox.classList.toggle('d-none');
      });

      optionButtons.forEach(btn => {
        btn.addEventListener('click', () => {
          if (answeredQuestions[currentIndex] !== undefined) return;

          const chosenIdx = parseInt(btn.getAttribute('data-index'), 10);
          const isCorrect = chosenIdx === q.correctIndex;

          answeredQuestions[currentIndex] = { chosen: chosenIdx, correct: isCorrect };

          optionButtons.forEach((b, bIdx) => {
            b.disabled = true;
            const icon = b.querySelector('.option-status-icon');
            if (bIdx === q.correctIndex) {
              b.classList.add('selected-correct');
              if (icon) icon.className = 'bi bi-check-circle-fill text-success fs-5';
            } else if (bIdx === chosenIdx) {
              b.classList.add('selected-wrong');
              if (icon) icon.className = 'bi bi-x-circle-fill text-danger fs-5';
            }
          });

          if (isCorrect) {
            scoreCorrect++;
          } else {
            scoreWrong++;
          }

          // Update header score pill
          card.querySelector('.score-correct').innerHTML = `<i class="bi bi-check"></i> ${scoreCorrect}`;
          card.querySelector('.score-wrong').innerHTML = `<i class="bi bi-x"></i> ${scoreWrong}`;

          // Show explanation
          explanationBox.innerHTML = `
            <div class="d-flex align-items-center gap-2 mb-1 fw-bold ${isCorrect ? 'text-success' : 'text-warning'}">
              <i class="bi ${isCorrect ? 'bi-check2-circle' : 'bi-exclamation-circle'}"></i>
              <span>${isCorrect ? '¡Correcto!' : 'Respuesta a revisar'}</span>
            </div>
            <div>${escapeHtml(q.explanation || 'Excelente razonamiento técnico.')}</div>
          `;
          explanationBox.classList.remove('d-none');

          nextBtn.disabled = false;
        });
      });

      nextBtn.addEventListener('click', () => {
        currentIndex++;
        renderCurrentQuestion();
      });
    }

    function renderQuizSummary() {
      const total = questions.length;
      const ratio = total > 0 ? (scoreCorrect / total) : 0;
      let badgeClass = 'inicial';
      let badgeText = 'Nivel: Inicial';
      let feedback = 'Es un buen punto de partida. Te recomiendo repasar la estructura básica y selectores.';

      if (ratio === 1) {
        badgeClass = 'destacado';
        badgeText = 'Nivel: Destacado 🌟';
        feedback = '¡Dominio impecable! Comprendes con total solidez la sintaxis y los principios evaluados.';
      } else if (ratio >= 0.7) {
        badgeClass = 'logrado';
        badgeText = 'Nivel: Logrado ✅';
        feedback = '¡Muy buen trabajo! Tienes claros los conceptos centrales, solo afina detalles en los casos especiales.';
      } else if (ratio >= 0.4) {
        badgeClass = 'en_proceso';
        badgeText = 'Nivel: En Proceso 🔄';
        feedback = 'Vas por buen camino. Enfócate en practicar etiquetas semánticas y el flujo del modelo de caja.';
      }

      card.innerHTML = `
        <div class="quiz-header">
          <div class="quiz-title-wrapper">
            <span class="quiz-badge bg-success">Completado</span>
            <h6 class="quiz-main-title">${escapeHtml(quiz.title || 'Evaluación Diagnóstica')}</h6>
          </div>
          <div class="quiz-score-pill">
            <span class="score-correct"><i class="bi bi-check"></i> ${scoreCorrect} de ${total}</span>
          </div>
        </div>

        <div class="quiz-progress-track">
          <div class="quiz-progress-bar" style="width: 100%; background: #10b981;"></div>
        </div>

        <div class="quiz-body quiz-summary-card">
          <div class="quiz-summary-badge ${badgeClass}">${badgeText}</div>
          <h4 class="text-white fw-bold mb-2">Acertaste ${scoreCorrect} de ${total} preguntas</h4>
          <p class="text-secondary mx-auto mb-4" style="max-width: 500px; font-size: 0.95rem;">
            ${escapeHtml(feedback)}
          </p>

          <button class="btn btn-primary-custom px-4 py-2" id="btnRestartQuiz">
            <i class="bi bi-arrow-repeat me-2"></i>Repetir Test
          </button>
        </div>
      `;

      card.querySelector('#btnRestartQuiz').addEventListener('click', () => {
        currentIndex = 0;
        scoreCorrect = 0;
        scoreWrong = 0;
        answeredQuestions = {};
        renderCurrentQuestion();
      });
    }

    renderCurrentQuestion();
    return card;
  }

  function renderMessage(role, text, timestamp = formatTime(), shouldScroll = true) {
    if (welcomeBanner) welcomeBanner.classList.add('d-none');

    const isUser = role === 'user';
    const messageRow = document.createElement('div');
    messageRow.className = `message-row ${isUser ? 'user-row' : 'assistant-row'} d-flex align-items-start gap-2 gap-md-3 mb-3`;

    const currentIcon = AGENT_CONFIGS[currentAgent].iconClass;
    const isEvaluator = currentAgent === 'evaluator';

    if (isUser) {
      messageRow.innerHTML = `
        <div class="user-bubble-wrapper d-flex flex-column align-items-end flex-grow-1">
          <div class="user-bubble">
            ${escapeHtml(text)}
          </div>
          <span class="message-meta">${timestamp}</span>
        </div>
        <div class="message-avatar user-avatar flex-shrink-0">
          <i class="bi bi-person-fill"></i>
        </div>
      `;
    } else {
      const messageId = 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

      messageRow.innerHTML = `
        <div class="message-avatar assistant-avatar flex-shrink-0 ${isEvaluator ? 'evaluator-avatar' : ''}">
          <i class="bi ${currentIcon}"></i>
        </div>
        <div class="assistant-bubble flex-grow-1">
          <div class="markdown-content" id="${messageId}"></div>
          <div class="message-actions d-flex justify-content-between align-items-center mt-2 pt-2 border-top border-secondary-subtle">
            <span class="message-meta">${timestamp} · ${AGENT_CONFIGS[currentAgent].name}</span>
            <button class="btn-message-action btn-copy" data-target="${messageId}" title="Copiar respuesta">
              <i class="bi bi-clipboard"></i> <span>Copiar</span>
            </button>
          </div>
        </div>
      `;

      // Render markdown or interactive dynamic quiz widget
      const contentEl = messageRow.querySelector(`#${messageId}`);
      if (contentEl) {
        parseAndRenderQuiz(text, contentEl);
      }
    }

    chatMessages.insertBefore(messageRow, typingIndicator);

    if (!isUser && window.hljs) {
      messageRow.querySelectorAll('pre code').forEach(block => {
        hljs.highlightElement(block);
      });
    }

    if (!isUser) {
      const copyBtn = messageRow.querySelector('.btn-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => handleCopyResponse(copyBtn, text));
      }
    }

    if (shouldScroll) {
      scrollToBottom(true);
    }
  }

  function renderErrorMessage(errorText) {
    if (welcomeBanner) welcomeBanner.classList.add('d-none');

    const messageRow = document.createElement('div');
    messageRow.className = 'message-row assistant-row d-flex align-items-start gap-2 gap-md-3 mb-3';
    messageRow.innerHTML = `
      <div class="message-avatar flex-shrink-0" style="background: rgba(239, 68, 68, 0.2); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.4);">
        <i class="bi bi-exclamation-triangle-fill"></i>
      </div>
      <div class="assistant-bubble flex-grow-1" style="border-color: rgba(239, 68, 68, 0.3); background: rgba(30, 20, 25, 0.8);">
        <div class="d-flex align-items-center gap-2 mb-2 text-danger fw-bold">
          <i class="bi bi-slash-circle"></i>
          <span>No se pudo completar la consulta</span>
        </div>
        <p class="mb-0 text-light" style="font-size: 0.92rem; line-height: 1.5;">
          ${escapeHtml(errorText)}
        </p>
        <div class="message-actions mt-2 pt-2 border-top border-secondary">
          <span class="message-meta">${formatTime()}</span>
        </div>
      </div>
    `;

    chatMessages.insertBefore(messageRow, typingIndicator);
    scrollToBottom(true);
  }

  function handleCopyResponse(button, text) {
    navigator.clipboard.writeText(text).then(() => {
      const icon = button.querySelector('i');
      const label = button.querySelector('span');
      if (icon) icon.className = 'bi bi-check2 text-success';
      if (label) label.textContent = '¡Copiado!';
      setTimeout(() => {
        if (icon) icon.className = 'bi bi-clipboard';
        if (label) label.textContent = 'Copiar';
      }, 2000);
    }).catch(err => {
      console.error('Copy failed:', err);
      showToast('No se pudo copiar el texto al portapapeles', 'warning');
    });
  }

  function scrollToBottom(smooth = true) {
    requestAnimationFrame(() => {
      // Use smooth scroll only if requested and not on fast-updating mobile
      const isMobile = window.innerWidth <= 576;
      chatMessages.scrollTo({
        top: chatMessages.scrollHeight,
        behavior: (smooth && !isMobile) ? 'smooth' : 'auto'
      });
    });
  }

  function setTypingVisible(visible) {
    if (visible) {
      typingIndicator.classList.remove('d-none');
      scrollToBottom(true);
    } else {
      typingIndicator.classList.add('d-none');
    }
  }

  function setSendingState(sending) {
    isProcessing = sending;
    btnSend.disabled = sending;
    messageInput.disabled = sending;

    if (sending) {
      btnIconNormal.classList.add('d-none');
      btnIconLoading.classList.remove('d-none');
    } else {
      btnIconNormal.classList.remove('d-none');
      btnIconLoading.classList.add('d-none');
      messageInput.focus();
    }
  }

  function showToast(message, type = 'info') {
    toastMessage.textContent = message;
    if (type === 'error') {
      toastIcon.className = 'bi bi-exclamation-circle-fill text-danger';
    } else if (type === 'warning') {
      toastIcon.className = 'bi bi-exclamation-triangle-fill text-warning';
    } else {
      toastIcon.className = 'bi bi-info-circle-fill text-primary';
    }
    notificationToast.show();
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // =========================================================================
  // Send Message Flow
  // =========================================================================

  async function handleSendMessage(rawText) {
    const text = (rawText || messageInput.value || '').trim();

    if (!text) {
      messageInput.focus();
      return;
    }

    if (text.length > 2000) {
      showToast('El mensaje no puede superar los 2000 caracteres.', 'warning');
      return;
    }

    if (isProcessing) return;

    // Reset input
    messageInput.value = '';
    updateTextareaHeight();
    updateCharCounter();

    // Render user message
    const nowTimestamp = formatTime();
    renderMessage('user', text, nowTimestamp, true);

    // Prepare bounded history
    const historyPayload = conversationHistory.map(item => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      text: item.text
    }));

    conversationHistory.push({
      role: 'user',
      text: text,
      timestamp: nowTimestamp
    });
    saveConversation();

    setSendingState(true);
    setTypingVisible(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          agent: currentAgent
        })
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || !data.success) {
        const errorMsg = (data && data.error)
          ? data.error
          : `Error en el servidor (${response.status} ${response.statusText})`;
        renderErrorMessage(errorMsg);
      } else {
        const assistantTimestamp = formatTime();
        renderMessage('assistant', data.reply, assistantTimestamp, true);

        conversationHistory.push({
          role: 'assistant',
          text: data.reply,
          timestamp: assistantTimestamp
        });
        saveConversation();
      }
    } catch (networkError) {
      console.error('Fetch error:', networkError);
      renderErrorMessage(
        'No se pudo conectar con el servidor de Eduquest. ' +
        'Verifica que el servidor Node.js esté en ejecución y que tengas conexión a internet.'
      );
    } finally {
      setTypingVisible(false);
      setSendingState(false);
    }
  }

  // =========================================================================
  // Input Auto-Resize & Character Counter
  // =========================================================================

  function updateTextareaHeight() {
    messageInput.style.height = 'auto';
    const newHeight = Math.min(messageInput.scrollHeight, 120);
    messageInput.style.height = `${newHeight}px`;
  }

  function updateCharCounter() {
    const len = messageInput.value.length;
    charCount.textContent = len;
    if (len > 1800) {
      charCount.classList.add('text-warning');
    } else {
      charCount.classList.remove('text-warning');
    }
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================

  // Agent Cards Click in Offcanvas
  if (cardAgentTutor) {
    cardAgentTutor.addEventListener('click', () => {
      setAgent('tutor');
      if (offcanvasInstance) offcanvasInstance.hide();
      showToast('Cambiado a Agente Tutor (Mentor socrático).', 'info');
    });
  }

  if (cardAgentEvaluator) {
    cardAgentEvaluator.addEventListener('click', () => {
      setAgent('evaluator');
      if (offcanvasInstance) offcanvasInstance.hide();
      showToast('Cambiado a Agente Evaluador (Rúbrica formativa).', 'info');
    });
  }

  // Header quick tabs click
  const btnTabTutor = document.getElementById('btnTabTutor');
  const btnTabEvaluator = document.getElementById('btnTabEvaluator');
  if (btnTabTutor) {
    btnTabTutor.addEventListener('click', () => {
      setAgent('tutor');
      showToast('Cambiado a Agente Tutor.', 'info');
    });
  }
  if (btnTabEvaluator) {
    btnTabEvaluator.addEventListener('click', () => {
      setAgent('evaluator');
      showToast('Cambiado a Agente Evaluador.', 'info');
    });
  }

  // Modal agent selection
  const btnModalSelectTutor = document.getElementById('btnModalSelectTutor');
  const btnModalSelectEvaluator = document.getElementById('btnModalSelectEvaluator');
  const infoModalEl = document.getElementById('infoModal');
  let infoModalInstance = null;
  if (infoModalEl && window.bootstrap) {
    infoModalInstance = bootstrap.Modal.getOrCreateInstance(infoModalEl);
  }

  if (btnModalSelectTutor) {
    btnModalSelectTutor.addEventListener('click', () => {
      setAgent('tutor');
      if (infoModalInstance) infoModalInstance.hide();
      showToast('Cambiado a Agente Tutor.', 'info');
    });
  }
  if (btnModalSelectEvaluator) {
    btnModalSelectEvaluator.addEventListener('click', () => {
      setAgent('evaluator');
      if (infoModalInstance) infoModalInstance.hide();
      showToast('Cambiado a Agente Evaluador.', 'info');
    });
  }

  // Form submit
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSendMessage();
  });

  // Enter to send, Shift+Enter for new line
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  messageInput.addEventListener('input', () => {
    updateTextareaHeight();
    updateCharCounter();
  });

  // Clear chat triggers
  function triggerClear() {
    if (conversationHistory.length === 0) {
      showToast('No hay mensajes en la conversación para borrar.', 'info');
      return;
    }
    confirmClearModal.show();
  }

  btnClearChat.addEventListener('click', triggerClear);
  if (btnSidebarNewChat) {
    btnSidebarNewChat.addEventListener('click', () => {
      if (offcanvasInstance) offcanvasInstance.hide();
      triggerClear();
    });
  }

  btnConfirmClear.addEventListener('click', () => {
    clearConversation();
    confirmClearModal.hide();
  });

  // Check backend health on startup
  async function checkServerHealth() {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        if (!data.apiKeyConfigured) {
          console.warn('[Eduquest]: GEMINI_API_KEY no está configurada en el archivo .env del servidor.');
        }
      }
    } catch (e) {
      console.warn('[Eduquest]: No se pudo conectar al endpoint de salud del servidor.');
    }
  }

  // Initialize selected agent & load conversation
  setAgent(currentAgent, true);
  checkServerHealth();
});
