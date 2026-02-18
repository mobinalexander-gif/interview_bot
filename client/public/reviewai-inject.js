(function() {
  if (window.__reviewai_injected) return;
  window.__reviewai_injected = true;

  var API_BASE = '__API_BASE__';

  var style = document.createElement('style');
  style.textContent = `
    .rai-controls {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-left: 8px;
      vertical-align: middle;
    }
    .rai-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 2px solid #444;
      background: #1a1a2e;
      cursor: pointer;
      transition: all 0.2s;
      padding: 0;
      font-size: 16px;
      line-height: 1;
    }
    .rai-btn:hover {
      transform: scale(1.1);
    }
    .rai-btn-positive {
      color: #888;
    }
    .rai-btn-positive:hover,
    .rai-btn-positive.rai-active {
      border-color: #22c55e;
      color: #22c55e;
      background: rgba(34,197,94,0.15);
    }
    .rai-btn-negative {
      color: #888;
    }
    .rai-btn-negative:hover,
    .rai-btn-negative.rai-active {
      border-color: #ef4444;
      color: #ef4444;
      background: rgba(239,68,68,0.15);
    }
    .rai-btn-generate {
      width: auto;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 600;
      color: #fff;
      background: #3b82f6;
      border-color: #3b82f6;
      gap: 4px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .rai-btn-generate:hover {
      background: #2563eb;
      border-color: #2563eb;
    }
    .rai-btn-generate:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }
    .rai-spinner {
      display: inline-block;
      width: 12px;
      height: 12px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: rai-spin 0.6s linear infinite;
    }
    @keyframes rai-spin {
      to { transform: rotate(360deg); }
    }
    .rai-badge {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #3b82f6;
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 4px 20px rgba(59,130,246,0.4);
      z-index: 99999;
      display: flex;
      align-items: center;
      gap: 6px;
      cursor: default;
      transition: opacity 0.3s;
    }
    .rai-toast {
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      border-radius: 10px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 13px;
      font-weight: 500;
      z-index: 100000;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      animation: rai-slidein 0.3s ease-out;
    }
    .rai-toast-success {
      background: #22c55e;
      color: white;
    }
    .rai-toast-error {
      background: #ef4444;
      color: white;
    }
    @keyframes rai-slidein {
      from { transform: translateX(100px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
  document.head.appendChild(style);

  function showToast(message, type) {
    var toast = document.createElement('div');
    toast.className = 'rai-toast rai-toast-' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(function() {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(function() { toast.remove(); }, 300);
    }, 3000);
  }

  function findQuestionBlocks() {
    var blocks = [];
    var textareas = document.querySelectorAll('textarea');

    textareas.forEach(function(textarea) {
      var questionText = '';

      var labelId = textarea.getAttribute('aria-labelledby');
      if (labelId) {
        var labelEl = document.getElementById(labelId);
        if (labelEl) questionText = labelEl.textContent.trim();
      }

      if (!questionText) {
        var id = textarea.id;
        if (id) {
          var label = document.querySelector('label[for="' + id + '"]');
          if (label) questionText = label.textContent.trim();
        }
      }

      if (!questionText) {
        var parentLabel = textarea.closest('label');
        if (parentLabel) questionText = parentLabel.textContent.trim();
      }

      var container = textarea.closest('[class*="question"], [class*="card"], [class*="block"], [class*="item"], [class*="section"], [data-question], [role="group"]') || textarea.parentElement.parentElement.parentElement;
      if (!container) container = textarea.parentElement;

      if (!questionText && container) {
        var dataQ = container.getAttribute('data-question');
        if (dataQ) questionText = dataQ;
      }

      if (!questionText && container) {
        var headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6, label, p, span, div');
        for (var i = 0; i < headings.length; i++) {
          var el = headings[i];
          if (el.contains(textarea)) continue;
          var text = el.textContent.trim();
          if (text.length > 15 && !text.includes('Feedback') && !text.includes('mandatory') && !text.includes('RATING')) {
            questionText = text;
            break;
          }
        }
      }

      if (!questionText) {
        var prev = container ? container.previousElementSibling : null;
        if (prev) questionText = prev.textContent.trim();
      }

      if (questionText && questionText.length > 10) {
        blocks.push({ textarea: textarea, question: questionText, container: container });
      }
    });

    return blocks;
  }

  async function generateFeedback(question, sentiment) {
    var response = await fetch(API_BASE + '/api/generate-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question, sentiment: sentiment })
    });

    if (!response.ok) {
      var err = await response.json();
      throw new Error(err.message || 'Failed to generate feedback');
    }

    var data = await response.json();
    return data.feedback;
  }

  function injectControls(block) {
    if (block.textarea.dataset.raiInjected) return;
    block.textarea.dataset.raiInjected = 'true';

    var selectedSentiment = null;

    var controls = document.createElement('div');
    controls.className = 'rai-controls';

    var btnPositive = document.createElement('button');
    btnPositive.className = 'rai-btn rai-btn-positive';
    btnPositive.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
    btnPositive.title = 'Positive feedback';

    var btnNegative = document.createElement('button');
    btnNegative.className = 'rai-btn rai-btn-negative';
    btnNegative.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"/></svg>';
    btnNegative.title = 'Negative feedback';

    var btnGenerate = document.createElement('button');
    btnGenerate.className = 'rai-btn rai-btn-generate';
    btnGenerate.disabled = true;
    btnGenerate.innerHTML = 'AI Fill';

    btnPositive.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      selectedSentiment = 'positive';
      btnPositive.classList.add('rai-active');
      btnNegative.classList.remove('rai-active');
      btnGenerate.disabled = false;
    });

    btnNegative.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      selectedSentiment = 'negative';
      btnNegative.classList.add('rai-active');
      btnPositive.classList.remove('rai-active');
      btnGenerate.disabled = false;
    });

    btnGenerate.addEventListener('click', async function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (!selectedSentiment) return;

      btnGenerate.disabled = true;
      btnGenerate.innerHTML = '<span class="rai-spinner"></span> Generating...';

      try {
        var feedback = await generateFeedback(block.question, selectedSentiment);
        block.textarea.value = feedback;
        block.textarea.dispatchEvent(new Event('input', { bubbles: true }));
        block.textarea.dispatchEvent(new Event('change', { bubbles: true }));
        var nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeInputValueSetter.call(block.textarea, feedback);
        block.textarea.dispatchEvent(new Event('input', { bubbles: true }));
        showToast('Feedback filled successfully!', 'success');
      } catch (err) {
        showToast('Error: ' + err.message, 'error');
      }

      btnGenerate.innerHTML = 'AI Fill';
      btnGenerate.disabled = false;
    });

    controls.appendChild(btnPositive);
    controls.appendChild(btnNegative);
    controls.appendChild(btnGenerate);

    block.textarea.parentElement.insertBefore(controls, block.textarea);
  }

  function init() {
    var blocks = findQuestionBlocks();

    if (blocks.length === 0) {
      showToast('No question blocks found on this page', 'error');
      return;
    }

    blocks.forEach(injectControls);

    var badge = document.createElement('div');
    badge.className = 'rai-badge';
    badge.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.912 5.813h6.123l-4.95 3.602 1.892 5.813L12 14.625l-4.977 3.603 1.892-5.813-4.95-3.602h6.123z"/></svg> ReviewAI (' + blocks.length + ' questions)';
    document.body.appendChild(badge);

    showToast('ReviewAI: Found ' + blocks.length + ' question(s). Use the controls to generate feedback.', 'success');
  }

  init();
})();
