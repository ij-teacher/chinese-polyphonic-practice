(() => {
  const questions = [
    { prompt: '「長」大', options: ['生長', '長度', '長髮', '長短'], answer: 0, reading: 'ㄓㄤˇ' },
    { prompt: '「行」走', options: ['銀行', '行業', '行動', '內行'], answer: 2, reading: 'ㄒㄧㄥˊ' },
    { prompt: '「重」要', options: ['重新', '重複', '重來', '體重'], answer: 3, reading: 'ㄓㄨㄥˋ' },
    { prompt: '快「樂」', options: ['音樂', '樂園', '樂器', '樂團'], answer: 1, reading: 'ㄌㄜˋ' },
    { prompt: '「還」錢', options: ['還好', '還有', '還書', '還沒'], answer: 2, reading: 'ㄏㄨㄢˊ' },
    { prompt: '「教」室', options: ['教書', '教課', '教學', '教育'], answer: 3, reading: 'ㄐㄧㄠˋ' },
    { prompt: '睡「覺」', options: ['感覺', '午覺', '覺得', '發覺'], answer: 1, reading: 'ㄐㄧㄠˋ' },
    { prompt: '「種」菜', options: ['種子', '種類', '種植', '各種'], answer: 2, reading: 'ㄓㄨㄥˋ' },
    { prompt: '「假」期', options: ['假話', '假裝', '假日', '真假'], answer: 2, reading: 'ㄐㄧㄚˋ' },
    { prompt: '「數」學', options: ['數錢', '倒數', '數星星', '數字'], answer: 3, reading: 'ㄕㄨˋ' },
    { prompt: '「都」是', options: ['都市', '首都', '都有', '古都'], answer: 2, reading: 'ㄉㄡ' },
    { prompt: '「量」體重', options: ['數量', '重量', '測量', '力量'], answer: 2, reading: 'ㄌㄧㄤˊ' }
  ];

  const game = document.querySelector('#catch-game');
  const qrUrl = new URL('assets/catch-game-qr.png?v=play', document.currentScript.src);
  game.innerHTML = `
  <div class="catch-console">
    <div class="catch-heading">
      <div><h2 id="catch-title">多音字接接樂</h2>
      <p>接住與題目中標示的字讀音相同的詞，讓其他詞掉下去。</p></div>
      <p id="catch-score" class="catch-score" hidden></p>
    </div>
    <div id="catch-intro">
      <div>
        <button id="catch-start" type="button">開始遊戲</button>
        <button id="catch-untimed" type="button" class="secondary">不限時練習</button>
      </div>
      <figure class="catch-qr">
        <img src="${qrUrl}" width="164" height="164" alt="接詞遊戲 QR code">
        <figcaption class="small">掃描 QR code，直接開啟遊戲</figcaption>
      </figure>
    </div>
    <p id="catch-prompt" class="catch-prompt" tabindex="-1" hidden></p>
    <div id="catch-field" class="catch-field" tabindex="0" role="group" aria-label="落下區，按左右鍵移動接板" hidden>
      <span class="catch-block"></span>
      <span class="catch-block"></span>
      <span class="catch-block"></span>
      <span class="catch-block"></span>
      <span id="catch-paddle" class="catch-paddle" aria-hidden="true"></span>
    </div>
    <div id="catch-options" class="catch-options" role="group" aria-label="選擇讀音相同的詞語" hidden>
      <button type="button"></button>
      <button type="button"></button>
      <button type="button"></button>
      <button type="button"></button>
    </div>
    <div class="catch-actions">
      <button id="catch-next" type="button" class="secondary" hidden>下一題</button>
      <button id="catch-reset" type="button" class="secondary" hidden>返回遊戲選單</button>
    </div>
    <p id="catch-feedback" class="catch-feedback" role="status" hidden></p>
  </div>
  `;
  const intro = game.querySelector('#catch-intro');
  const start = game.querySelector('#catch-start');
  const score = game.querySelector('#catch-score');
  const prompt = game.querySelector('#catch-prompt');
  const questionNumber = document.createElement('span');
  questionNumber.className = 'catch-question-number';
  const questionWord = document.createElement('span');
  questionWord.className = 'catch-question-word';
  const field = game.querySelector('#catch-field');
  const blocks = [...field.querySelectorAll('.catch-block')];
  const paddle = game.querySelector('#catch-paddle');
  const choices = game.querySelector('#catch-options');
  const buttons = [...choices.querySelectorAll('button')];
  const feedback = game.querySelector('#catch-feedback');
  const next = game.querySelector('#catch-next');
  const reset = game.querySelector('#catch-reset');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dropPositions = [12.5, 37.5, 62.5, 87.5];
  const dropDelays = [0, 920, 370, 1550];
  const previousPositions = [];
  const fallDuration = 5000;
  const feedbackDuration = 1500;
  let round;
  let correct;
  let falling;
  let playing = false;
  let paddleX;
  let animationId;
  let advanceTimer;
  let elapsed;
  let lastFrame;
  let pendingDrops;

  function movePaddle(x) {
    const edge = 50 * paddle.offsetWidth / field.clientWidth;
    paddleX = Math.max(edge, Math.min(100 - edge, x));
    paddle.style.left = `${paddleX}%`;
  }

  function showScore() {
    score.textContent = `答對 ${correct} 題`;
  }

  function finishRound(selected) {
    const restoreFocus = game.contains(document.activeElement);
    playing = false;
    cancelAnimationFrame(animationId);

    const question = questions[round];
    const matched = selected === question.answer;
    if (matched) correct += 1;
    showScore();

    if (falling) {
      if (selected !== -1) {
        const resultClass = matched ? 'catch-correct' : 'catch-incorrect';
        blocks[selected].classList.add(resultClass);
        paddle.classList.add(matched ? 'catch-paddle-hit' : 'catch-paddle-error');
        for (const { block } of pendingDrops) block.hidden = true;
      }
    } else {
      buttons[question.answer].classList.add('catch-correct');
      if (!matched) buttons[selected].classList.add('catch-incorrect');
      buttons.forEach(button => { button.disabled = true; });
    }

    const result = matched ? '答對了！' : selected === -1 ? '沒接到！' : '再試試！';
    feedback.textContent = `${result}「${question.options[question.answer]}」和「${question.prompt.replace(/[「」]/g, '')}」的「${question.prompt.match(/「(.)」/)[1]}」都讀 ${question.reading}。`;
    feedback.hidden = false;
    if (restoreFocus && !falling) prompt.focus({ preventScroll: true });
    scheduleAdvance();
  }

  function shuffled(values) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function showBlocks() {
    const positions = shuffled(dropPositions);
    const prior = previousPositions[round];
    if (prior && positions.every((position, i) => position === prior[i])) {
      [positions[0], positions[1]] = [positions[1], positions[0]];
    }
    previousPositions[round] = positions;
    const delays = shuffled(dropDelays);
    pendingDrops = blocks.map((block, index) => {
      const delay = delays[index];
      block.textContent = questions[round].options[index];
      block.style.left = `${positions[index]}%`;
      block.style.setProperty('--fall-progress', 0);
      block.classList.remove('catch-correct', 'catch-incorrect', 'catch-missed');
      block.hidden = delay > 0;
      return { block, index, delay };
    }).sort((a, b) => a.delay - b.delay);
    paddle.classList.remove('catch-paddle-hit', 'catch-paddle-error');
    elapsed = 0;
    lastFrame = undefined;
  }

  function animate(now) {
    if (lastFrame !== undefined) elapsed += now - lastFrame;
    lastFrame = now;
    while (pendingDrops.length && elapsed >= pendingDrops[0].delay + fallDuration) {
      const { block, index } = pendingDrops.shift();
      block.style.setProperty('--fall-progress', 1);
      block.hidden = false;
      const catcher = paddle.getBoundingClientRect();
      const word = block.getBoundingClientRect();
      const overlap = Math.min(word.right, catcher.right) - Math.max(word.left, catcher.left);
      if (overlap > Math.min(word.width, catcher.width) / 2) {
        finishRound(index);
        return;
      }
      block.classList.add('catch-missed');
    }

    if (!pendingDrops.length) {
      finishRound(-1);
      return;
    }

    for (const { block, delay } of pendingDrops) {
      if (elapsed < delay) break;
      block.hidden = false;
      block.style.setProperty('--fall-progress', (elapsed - delay) / fallDuration);
    }
    animationId = requestAnimationFrame(animate);
  }

  function showRound(restoreFocus = true) {
    const question = questions[round];
    playing = true;
    questionNumber.textContent = `第 ${round + 1}／${questions.length} 題`;
    questionWord.textContent = question.prompt;
    prompt.replaceChildren(questionNumber, ' ', questionWord);
    prompt.hidden = false;
    feedback.hidden = true;
    field.hidden = !falling;
    choices.hidden = falling;
    next.hidden = falling;

    if (falling) {
      movePaddle(50);
      showBlocks();
      if (restoreFocus) field.focus({ preventScroll: true });
      animationId = requestAnimationFrame(animate);
      return;
    }

    buttons.forEach((button, i) => {
      button.disabled = false;
      button.classList.remove('catch-correct', 'catch-incorrect');
      button.textContent = question.options[i];
    });
    if (restoreFocus) prompt.focus({ preventScroll: true });
  }

  function begin(timed) {
    round = 0;
    correct = 0;
    falling = timed && !reducedMotion.matches;
    intro.hidden = true;
    score.hidden = false;
    reset.hidden = false;
    showScore();
    showRound();
    prompt.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  function moveToPointer(event) {
    const bounds = field.getBoundingClientRect();
    movePaddle(100 * (event.clientX - bounds.left) / bounds.width);
  }

  start.addEventListener('click', () => begin(true));
  game.querySelector('#catch-untimed').addEventListener('click', () => begin(false));
  buttons.forEach((button, i) => button.addEventListener('click', () => finishRound(i)));
  field.addEventListener('keydown', event => {
    if (!playing || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    movePaddle(paddleX + (event.key === 'ArrowRight' ? 5 : -5));
  });
  field.addEventListener('pointerdown', event => {
    if (!playing || event.button !== 0) return;
    field.setPointerCapture(event.pointerId);
    moveToPointer(event);
  });
  field.addEventListener('pointermove', event => {
    if (playing && field.hasPointerCapture(event.pointerId)) moveToPointer(event);
  });
  document.addEventListener('visibilitychange', () => {
    if (!feedback.hidden) scheduleAdvance();
    if (!playing || !falling) return;
    cancelAnimationFrame(animationId);
    lastFrame = undefined;
    if (!document.hidden) animationId = requestAnimationFrame(animate);
  });

  function scheduleAdvance() {
    clearTimeout(advanceTimer);
    if (!document.hidden) advanceTimer = setTimeout(advanceRound, feedbackDuration);
  }

  next.addEventListener('click', advanceRound);

  function advanceRound() {
    clearTimeout(advanceTimer);
    const restoreFocus = game.contains(document.activeElement);
    round += 1;
    if (round < questions.length) {
      showRound(restoreFocus);
      return;
    }
    playing = false;
    field.hidden = true;
    choices.hidden = true;
    next.hidden = true;
    feedback.hidden = true;
    prompt.textContent = `遊戲完成！答對 ${correct}／${questions.length} 題。`;
    if (restoreFocus) prompt.focus({ preventScroll: true });
  }

  reset.addEventListener('click', () => {
    playing = false;
    cancelAnimationFrame(animationId);
    clearTimeout(advanceTimer);
    for (const element of [score, prompt, field, choices, feedback, next, reset]) element.hidden = true;
    intro.hidden = false;
    start.focus({ preventScroll: true });
    start.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
})();
