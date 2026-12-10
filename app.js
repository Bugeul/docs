// 부글부글 가오픈 페이지. 맛보기 대화는 미리 써 둔 대본이고 AI를 부르지 않는다.
(() => {
  // 신청은 <html data-api="https://…">의 주소(Cloudflare Worker)로 보낸다. data-api가 없으면 예약 버튼을
  // '곧 열려요'로 두고 아무것도 보내지 않는다. 내 컴퓨터(localhost)에서는 운영 대신 같은 서버로 보낸다.
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const base = local ? '' : document.documentElement.dataset.api;
  const LIVE = !!base || local;
  const API = (base || '') + '/api/v1/public';
  const $ = (id) => document.getElementById(id);

  // ── 방문·맛보기 숫자: 브라우저마다 하루 한 번만 센다 ──
  function count(event) {
    if (!LIVE) return;
    const key = 'bg_' + event, today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch { /* 사생활 보호 모드면 그냥 센다 */ }
    fetch(API + '/site-events', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }), keepalive: true,
    }).catch(() => {});
  }
  count('visit');
  // 인스타 프로필 링크(?from=ig)로 온 방문은 따로 센다. 누가 왔는지는 남기지 않는다.
  if (new URLSearchParams(location.search).get('from') === 'ig') count('visit_ig');

  // ── 맛보기 대본 ──
  // 각 단계는 고를 말 두 개, 고르면 부글이 상태(그림)와 한마디.
  const END = [
    ['말하고 나니까 좀 낫네', 'happy', '그치? 오늘 수고했어. 뚜껑 닫고 푹 자.'],
    ['아직 좀 남았어', 'calm', '그럼 가게 문 열면 마저 털어놔. 내가 끝까지 들어 줄게.'],
  ];
  const SCRIPTS = {
    '직장 스트레스': {
      steps: [
        [['퇴근 5분 전에 팀장이 일 줬어', 'angry', "아오! 퇴근 5분 남았는데?! 그거 분명 '간단한 거'라고 했지?"],
         ['내 기획안을 팀장이 자기 거처럼 발표했어', 'rage', '뭐?! 남의 밥을 그냥 퍼 갔다고? 잠깐, 뚜껑 좀 잡고 올게.']],
        [['그 자리에선 웃으면서 넘어갔어', 'simmer', '속은 끓는데 얼굴은 웃었구나. 그거 진짜 힘든 거야.'],
         ['한마디 하려다 그냥 참았어', 'listen', '참은 거 잘한 거야. 대신 여기선 다 꺼내. 나 다 들어.']],
        [['집에 와서도 계속 생각나', 'nod', '그치, 그런 건 씻어도 안 씻겨. 근데 네 잘못 아니야. 그건 확실해.'],
         ['내가 너무 예민한가 싶기도 해', 'pat', '예민한 게 아니라 정상이야. 그 상황에서 안 끓으면 그게 냄비냐?']],
      ],
      card: ['직장', "퇴근 5분 전에 날아온 '간단한 일'",
        '퇴근 직전에 팀장님이 오늘까지 해 달라며 일을 주셨어요. 웃으며 알겠다고 했는데 집에 와서도 계속 생각나요. 저만 이런 거 아니죠?', 128],
    },
    '인간관계': {
      steps: [
        [['필요할 때만 연락하는 친구가 있어', 'listen', '흠, 그건 좀 서운하겠다. 평소에도 그랬어?'],
         ['단톡방에서 나만 빼고 약속을 잡았더라', 'angry', '뭐? 나만 빼고? 그거 보는 순간 속이 확 끓었겠다.']],
        [['응, 한두 번이 아니야', 'simmer', '한두 번이 아니면 서운한 게 당연하지. 너만 맞춰 준 거잖아.'],
         ['내가 뭘 잘못했나 싶어', 'pat', '잘못한 거 없어. 서운하다는 건 네가 그만큼 아꼈다는 뜻이야.']],
        [['근데 막상 말은 못 하겠어', 'nod', '그 마음 알아. 당장 말 안 해도 돼. 일단 여기서 먼저 꺼내 놓자.'],
         ['그냥 거리를 좀 둘까 봐', 'nod', '그것도 방법이야. 네 마음 편한 쪽이 정답이야.']],
      ],
      card: ['친구·관계', '필요할 때만 연락하는 친구',
        '평소엔 연락이 없다가 부탁할 일이 생길 때만 연락하는 친구가 있어요. 한두 번이 아니라 서운한데, 막상 말은 못 하겠어요.', 214],
    },
    '연애 고민': {
      steps: [
        [['애인이 하루 종일 연락을 안 봐', 'uneasy', '하루 종일? 근데 인스타는 올렸지? …아 내가 다 열받네.'],
         ['기념일을 또 까먹었어', 'angry', "또?! '또'가 붙으면 그건 실수가 아니라 습관이야."]],
        [['물어보면 바빴대', 'simmer', '바빴대. 화장실 갈 시간은 있었을 텐데. 그래서 넌 뭐라고 했어?'],
         ['내가 너무 바라는 건가 싶어', 'pat', '안 바라. 연락 한 통, 기념일 하나 챙기는 건 기본 반찬이야.']],
        [['괜히 나만 서운한 사람 된 것 같아', 'nod', '서운한 건 서운한 거야. 그 마음 작게 만들 필요 없어.'],
         ['다음엔 제대로 얘기해 보려고', 'happy', '오, 멋있다. 얘기하기 전에 여기서 연습 한 판 해도 돼.']],
      ],
      card: ['연애', '하루 종일 안 읽는 메시지',
        '애인이 하루 종일 연락을 안 보다가 바빴다고만 해요. 제가 너무 바라는 건지, 괜히 저만 서운한 사람이 된 것 같아요.', 342],
    },
    '일상의 짜증': {
      steps: [
        [['윗집이 새벽마다 쿵쿵거려', 'rage', '새벽에?! 내 뚜껑도 같이 쿵쿵거린다 지금.'],
         ['지하철에서 누가 발 밟고 그냥 갔어', 'angry', '사과도 없이? 발도 아픈데 기분까지 밟혔네.']],
        [['말해 봤는데 그대로야', 'simmer', '말까지 했는데 그대로면 진짜 끓지. 넌 할 만큼 했어.'],
         ['별거 아닌데 하루 종일 기분이 별로야', 'listen', '별거 아닌 게 쌓이면 별거야. 그래서 오늘 더 지쳤구나.']],
        [['이런 걸로 짜증 내는 내가 좀 웃겨', 'happy', '웃기긴. 짜증 날 땐 짜증 내야 다음 날 덜 끓어.'],
         ['오늘은 그냥 빨리 자고 싶어', 'nod', '좋아. 오늘 짜증은 여기 두고 가. 내가 끓여서 날려 줄게.']],
      ],
      card: ['일상', '새벽마다 울리는 윗집 쿵쿵',
        '윗집이 새벽마다 쿵쿵거려요. 말도 해 봤는데 그대로라 요즘 하루 종일 기분이 별로예요.', 97],
    },
  };
  const HOT = new Set(['angry', 'rage']);

  const pot = $('pot'), steam = document.querySelector('.steam');
  const log = $('log'), choices = $('choices'), reset = $('reset');
  let busy = false;

  // 그림은 미리 받아 둔다(바뀔 때 깜빡이지 않게).
  ['listen', 'angry', 'rage', 'simmer', 'nod', 'pat', 'happy', 'calm', 'uneasy'].forEach((s) => { new Image().src = `assets/${s}.webp`; });

  function setPot(state) {
    pot.src = `assets/${state}.webp`;
    pot.classList.remove('shake', 'hop');
    void pot.offsetWidth; // 같은 연출을 다시 틀기 위해
    if (HOT.has(state)) pot.classList.add('shake');
    else if (state === 'happy') pot.classList.add('hop');
    steam.classList.toggle('on', HOT.has(state) || state === 'simmer');
  }

  function say(text, who) {
    const el = document.createElement('div');
    el.className = 'msg ' + who;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
    return el;
  }

  function offer(list) {
    choices.replaceChildren();
    list.forEach(([label, onPick, cta], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice' + (cta ? ' cta' : '');
      b.textContent = label;
      b.style.animationDelay = i * 60 + 'ms';
      b.onclick = () => { if (!busy) onPick(); };
      choices.appendChild(b);
    });
  }

  // 고른 말 → 듣는 중 → 반응
  function answer(line, then) {
    const [mine, state, reply] = line;
    busy = true;
    choices.replaceChildren();
    say(mine, 'me');
    setPot('listen');
    const typing = say('', 'bot typing');
    setTimeout(() => {
      typing.remove();
      setPot(state);
      say(reply, 'bot');
      busy = false;
      then();
    }, 900);
  }

  function step(script, i) {
    const lines = i < script.steps.length ? script.steps[i] : END;
    offer(lines.map((line) => [line[0], () => answer(line, () =>
      i < script.steps.length ? step(script, i + 1) : serve(script))]));
  }

  // 마지막엔 이 얘기가 어떻게 '사연 한 그릇'이 되는지 보여 준다.
  function serve(script) {
    const [cat, title, body, n] = script.card;
    setTimeout(() => {
      say('방금 얘기, 이런 식으로 순한맛 사연 한 그릇이 돼. 이름은 빼고.', 'bot');
      const card = document.createElement('div');
      card.className = 'bowl-card';
      card.innerHTML = `<div class="meta"><img src="assets/bowl.webp" alt="">${cat} · 익명의 손님</div>
        <b></b><p></p><button type="button" class="metoo"><img src="assets/ladle.webp" alt="">나도 그래 <span></span></button>`;
      card.querySelector('b').textContent = title;
      card.querySelector('p').textContent = body;
      const btn = card.querySelector('.metoo'), num = card.querySelector('span');
      num.textContent = n;
      btn.onclick = () => {
        const on = btn.classList.toggle('on');
        num.textContent = n + (on ? 1 : 0);
      };
      log.appendChild(card);
      log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
      offer([
        ['첫 손님으로 예약하기', () => $('reserve').scrollIntoView({ behavior: 'smooth' }), true],
        ['다른 얘기도 해 볼래', start],
      ]);
    }, 700);
  }

  function start() {
    log.replaceChildren();
    setPot('idle');
    reset.hidden = true;
    say('왔어? 앉아. 오늘 무슨 일 있었는데.', 'bot');
    offer(Object.keys(SCRIPTS).map((topic) => [topic, () => {
      count('demo');
      reset.hidden = false;
      choices.replaceChildren();
      say(topic + ' 얘기 좀 할게', 'me');
      setPot('nod');
      setTimeout(() => { say('오케이, 들어 보자. 뭐가 제일 열받았어?', 'bot'); step(SCRIPTS[topic], 0); }, 600);
    }]));
  }
  reset.onclick = start;
  start();

  // ── 첫 화면 부글이: 건드리면 뚜껑이 들썩인다 ──
  const heroPot = $('hero-pot'), heroImg = heroPot.querySelector('img'), heroBubble = $('hero-bubble');
  const POKES = [
    ['angry', '야! 건드리지 마.<br>지금 끓는 중이야.'],
    ['rage', '아오 진짜!<br>뚜껑 날아간다?!'],
    ['happy', '…농담이야.<br>얘기나 하고 가.'],
  ];
  let poke = 0, pokeTimer;
  heroPot.onclick = () => {
    const [state, line] = POKES[poke++ % POKES.length];
    heroImg.src = `assets/${state}.webp`;
    heroBubble.innerHTML = line;
    heroBubble.classList.remove('again'); void heroBubble.offsetWidth; heroBubble.classList.add('again');
    heroPot.classList.remove('shake'); void heroPot.offsetWidth;
    if (state !== 'happy') heroPot.classList.add('shake');
    clearTimeout(pokeTimer);
    pokeTimer = setTimeout(() => {
      heroImg.src = 'assets/idle.webp';
      heroBubble.innerHTML = '왔어? 앉아.<br>오늘 무슨 일 있었는데.';
    }, 3500);
  };

  // ── 바닥 예약 버튼: 첫 화면·예약 칸이 보이면 숨긴다 ──
  const dock = $('dock'), seen = new Set();
  new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    dock.classList.toggle('on', seen.size === 0);
  }).observe(document.querySelector('.hero'));
  new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    dock.classList.toggle('on', seen.size === 0);
  }).observe($('reserve'));

  // ── 사전예약 ──
  const form = $('form'), error = $('error'), submit = $('submit'), all = $('all');
  const boxes = ['age14', 'privacy', 'beta', 'marketing'].map((n) => form.elements[n]);

  all.onchange = () => boxes.forEach((b) => { b.checked = all.checked; });
  boxes.forEach((b) => { b.onchange = () => { all.checked = boxes.every((x) => x.checked); }; });
  document.querySelectorAll('[data-toggle]').forEach((b) => {
    b.onclick = (e) => {
      e.preventDefault();
      const box = $(b.dataset.toggle);
      box.hidden = !box.hidden;
      b.textContent = box.hidden ? '내용 보기' : '접기';
      b.setAttribute('aria-expanded', String(!box.hidden));
    };
  });

  function fail(msg) {
    error.textContent = msg;
    error.hidden = false;
  }

  if (!LIVE) {
    submit.disabled = true;
    submit.textContent = '사전예약은 곧 열려요';
    $('dock').textContent = '사전예약 곧 열려요 · 미리 보기';
  }

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!LIVE) return;
    error.hidden = true;
    const f = form.elements;
    const email = f.email.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return fail('이메일 주소를 다시 확인해 주세요.');
    if (!f.platform.value) return fail('쓰는 폰을 골라 주세요.');
    if (!f.age14.checked) return fail('만 14세 이상만 신청할 수 있어요.');
    if (!f.privacy.checked) return fail('개인정보 수집·이용에 동의해 주세요.');

    submit.disabled = true;
    submit.textContent = '예약하는 중…';
    try {
      const res = await fetch(API + '/waitlist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email, platform: f.platform.value, age14: true, privacy: true,
          beta: f.beta.checked, marketing: f.marketing.checked,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || '잠깐 문제가 생겼어요. 조금 뒤에 다시 해 주세요.');
      }
      form.hidden = true;
      $('done').hidden = false;
      $('done').scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (err) {
      fail(err.message.startsWith('Failed') ? '연결이 잠깐 끊겼어요. 다시 해 주세요.' : err.message);
    } finally {
      submit.disabled = false;
      submit.textContent = '첫 손님으로 예약하기';
    }
  };

  $('share').onclick = async () => {
    const data = { title: '부글부글', text: '속이 부글부글 끓는 날, 부글이에게 털어놓고 가.', url: new URL('./', location.href).href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        $('share').textContent = '링크 복사했어요';
      }
    } catch { /* 공유 창을 닫은 경우 */ }
  };
})();
