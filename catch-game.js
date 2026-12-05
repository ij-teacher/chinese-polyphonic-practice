(() => {
  const questions = [
    { prompt: '「長」大', options: ['生長', '長度', '長髮', '長短'], answer: 0, reading: 'ㄓㄤˇ' },
    { prompt: '「行」走', options: ['銀行', '行業', '行動', '內行'], answer: 2, reading: 'ㄒㄧㄥˊ' },
    { prompt: '「重」要', options: ['重新', '重複', '重來', '體重'], answer: 3, reading: 'ㄓㄨㄥˋ' },
    { prompt: '快「樂」', options: ['音樂', '樂園', '樂器', '樂團'], answer: 1, reading: 'ㄌㄜˋ' },
    { prompt: '「還」錢', options: ['還好', '還有', '還書', '還沒'], answer: 2, reading: 'ㄏㄨㄢˊ' },
    { prompt: '「教」室', options: ['教書', '教課', '教人唱歌', '教育'], answer: 3, reading: 'ㄐㄧㄠˋ' },
    { prompt: '睡「覺」', options: ['感覺', '午覺', '覺得', '發覺'], answer: 1, reading: 'ㄐㄧㄠˋ' },
    { prompt: '「種」菜', options: ['種子', '種類', '種植', '各種'], answer: 2, reading: 'ㄓㄨㄥˋ' },
    { prompt: '「假」期', options: ['假話', '假裝', '假日', '真假'], answer: 2, reading: 'ㄐㄧㄚˋ' },
    { prompt: '「數」學', options: ['數錢', '倒數十秒', '數星星', '數字'], answer: 3, reading: 'ㄕㄨˋ' },
    { prompt: '「都」是', options: ['都市', '首都', '都有', '古都'], answer: 2, reading: 'ㄉㄡ' },
    { prompt: '「量」體重', options: ['數量', '重量', '測量', '力量'], answer: 2, reading: 'ㄌㄧㄤˊ' }
  ];

  const game = document.querySelector('#catch-game');
  const intro = game.querySelector('#catch-intro');
  const start = game.querySelector('#catch-start');
  const untimed = game.querySelector('#catch-untimed');
  const score = game.querySelector('#catch-score');
  const prompt = game.querySelector('#catch-prompt');
  const field = game.querySelector('#catch-field');
  const lanes = [...field.querySelectorAll('.catch-lane')];
  const words = lanes.map(lane => lane.querySelector('.catch-word'));
  const feedback = game.querySelector('#catch-feedback');
  const next = game.querySelector('#catch-next');
  const reset = game.querySelector('#catch-reset');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fallDuration = 8000;
  let round;
  let correct;
  let selected;
  let falling;
  let playing = false;
  let animationId;
  let elapsed;
  let lastFrame;

  function selectLane(index) {
    selected = index;
    lanes.forEach((lane, i) => lane.classList.toggle('catch-selected', i === selected));
  }

  function showScore() {
    score.textContent = `答對 ${correct} 題`;
  }

  function finishRound() {
    playing = false;
    cancelAnimationFrame(animationId);

    const focusWasInGame = game.contains(document.activeElement);
    const question = questions[round];
    const matched = selected === question.answer;
    if (matched) correct += 1;
    showScore();

    lanes[question.answer].classList.add('catch-correct');
    if (!matched && selected !== -1) lanes[selected].classList.add('catch-incorrect');
    lanes.forEach(lane => { lane.disabled = true; });

    const result = matched ? '接對了！' : selected === -1 ? '時間到！' : '再試試！';
    feedback.textContent = `${result}「${question.options[question.answer]}」和「${question.prompt.replace(/[「」]/g, '')}」的「${question.prompt.match(/「(.)」/)[1]}」都讀 ${question.reading}。`;
    feedback.hidden = false;
    next.textContent = round + 1 === questions.length ? '查看成績' : '下一題';
    next.hidden = false;
    if (focusWasInGame) next.focus({ preventScroll: true });
  }

  function animate(now) {
    if (lastFrame !== undefined) elapsed += now - lastFrame;
    lastFrame = now;
    const progress = Math.min(elapsed / fallDuration, 1);
    field.style.setProperty('--fall-progress', progress);
    if (progress === 1) {
      finishRound();
      return;
    }
    animationId = requestAnimationFrame(animate);
  }

  function showRound() {
    const question = questions[round];
    playing = true;
    prompt.textContent = `第 ${round + 1}／${questions.length} 題　${question.prompt}`;
    prompt.hidden = false;
    feedback.hidden = true;
    next.hidden = true;
    field.hidden = false;
    field.classList.toggle('catch-falling', falling);
    field.style.setProperty('--fall-progress', 0);
    lanes.forEach((lane, i) => {
      lane.disabled = false;
      lane.classList.remove('catch-correct', 'catch-incorrect');
      words[i].textContent = question.options[i];
    });
    selectLane(-1);
    prompt.focus({ preventScroll: true });

    if (falling) {
      elapsed = 0;
      lastFrame = undefined;
      animationId = requestAnimationFrame(animate);
    }
  }

  function begin(timed) {
    round = 0;
    correct = 0;
    falling = timed && !motionPreference.matches;
    intro.hidden = true;
    score.hidden = false;
    reset.hidden = false;
    showScore();
    showRound();
  }

  start.addEventListener('click', () => begin(true));
  untimed.addEventListener('click', () => begin(false));
  lanes.forEach((lane, i) => lane.addEventListener('click', () => {
    selectLane(i);
    if (!falling) finishRound();
  }));
  game.addEventListener('keydown', event => {
    if (!playing || !falling || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    if (event.target !== prompt && !field.contains(event.target)) return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const index = selected === -1 ? (step === 1 ? 0 : lanes.length - 1) : selected + step;
    selectLane(Math.max(0, Math.min(lanes.length - 1, index)));
  });
  document.addEventListener('visibilitychange', () => {
    if (!playing || !falling) return;
    cancelAnimationFrame(animationId);
    lastFrame = undefined;
    if (!document.hidden) animationId = requestAnimationFrame(animate);
  });

  next.addEventListener('click', () => {
    round += 1;
    if (round < questions.length) {
      showRound();
      return;
    }
    field.hidden = true;
    feedback.hidden = true;
    next.hidden = true;
    prompt.textContent = `遊戲完成！答對 ${correct}／${questions.length} 題。`;
    prompt.focus({ preventScroll: true });
  });

  reset.addEventListener('click', () => {
    playing = false;
    cancelAnimationFrame(animationId);
    for (const element of [score, prompt, field, feedback, next, reset]) element.hidden = true;
    intro.hidden = false;
    start.focus({ preventScroll: true });
  });
})();
