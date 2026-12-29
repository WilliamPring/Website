// Ship a change to my homelab (demo/homelab.html).
//
// A step-through of what happens to a change in github.com/WilliamPring/Homelab. The rules
// come from the repo itself: renovate.json (automerge, minimumReleaseAge, labels),
// kubernetes/bootstrap/apps.yaml (the auto-sync allow-list: automated, no selfHeal, no prune),
// scripts/ci/check-conventions.sh and .github/workflows/render-diff.yaml. Version numbers are
// examples. Nothing here talks to the real cluster.
(() => {
  'use strict';

  const PIPELINE = ['Change', 'CI', 'Merge', 'Argo CD', 'Cluster'];
  const [CHANGE, CI, MERGE, ARGO, CLUSTER] = [0, 1, 2, 3, 4];

  // A step: s = stage index, k = ok | fail | warn | wait | info, t = what happens,
  // why = the reason (optional), bark = a phone notification (optional),
  // choice = { q, opts: [[label, branch]] }, end = the closing line.
  const SCENARIOS = [
    {
      id: 'kavita',
      title: 'Renovate bumps Kavita',
      blurb: 'A patch release for Kavita, the manga and comics reader. It is on the auto-deploy list.',
      stages: PIPELINE,
      steps: { start: [
        { s: CHANGE, k: 'info', t: 'Monday, before 9am. Renovate opens a PR: `kavita v0.9.1.4 → v0.9.1.5`. Labels: `dependencies`, `⚠️ db-migration`, `automerge`.',
          why: 'Kavita migrates its database on start, so the label is there. A non-major Kavita bump may still roll on its own; the label is a heads-up afterwards.' },
        { s: CHANGE, k: 'wait', t: '`minimumReleaseAge: 3 days`. Renovate will not merge a release younger than that.',
          why: 'Bad releases usually get pulled or patched within days. Waiting costs nothing.' },
        { s: CI, k: 'ok', t: 'CI: kustomize, helm and kubeconform ✓ · conventions ✓ · yamllint ✓' },
        { s: CI, k: 'info', t: 'render-diff comments on the PR with what changes in the rendered objects, not the files. One line: the image tag.',
          why: 'A one-line version bump can hide a chart that adds a container or drops a volume. You can only review what you can see.' },
        { s: MERGE, k: 'ok', t: 'CI is green, the release is 3 days old, it is not a major, and the file is on the automerge list. Renovate merges the PR itself.' },
        { s: ARGO, k: 'ok', t: 'Argo CD sees main move. `kavita` is on the auto-sync allow-list, so merging is deploying.' },
        { s: CLUSTER, k: 'ok', t: 'The new pod passes its readiness probe and replaces the old one.', bark: 'media · kavita deployed' },
        { end: 'No human step, and Bark tells me afterwards. That is reserved for the apps on the allow-list.' },
      ] },
    },
    {
      id: 'immich',
      title: 'Renovate bumps Immich',
      blurb: 'A minor release for Immich, where every photo I own lives. It is not on the auto-deploy list.',
      stages: PIPELINE,
      steps: {
        start: [
          { s: CHANGE, k: 'info', t: 'Renovate opens a PR: `immich-server v3.3.5 → v3.4.0`. Labels: `dependencies`, `⚠️ db-migration`. No `automerge`.',
            why: 'Immich migrates its database on start. A bad migration is a restore, not a rollback, so it never merges itself.' },
          { s: CI, k: 'ok', t: 'CI: kustomize, helm and kubeconform ✓ · conventions ✓ · yamllint ✓' },
          { s: CI, k: 'info', t: 'render-diff posts the rendered diff on the PR.' },
          { s: MERGE, k: 'wait', t: 'The PR waits for me. I read the release notes, especially the breaking-changes section.' },
          { s: MERGE, k: 'ok', t: 'I merge.' },
          { s: ARGO, k: 'wait', t: 'Argo CD: `immich` is OutOfSync. It is not on the allow-list, so merging does not deploy.', bark: 'media · immich OutOfSync' },
          { s: ARGO, k: 'wait', choice: { q: 'Immich is OutOfSync and your phone just buzzed. What do you do?',
            opts: [['Sync now', 'rush'], ['Back up the database first', 'careful']] } },
        ],
        rush: [
          { s: CLUSTER, k: 'warn', t: 'The new server starts and runs its migration against the only copy of the photo library\'s database.',
            why: 'If it goes wrong there is no previous version to go back to: the schema has already moved.' },
          { end: 'This is the case the manual step exists for. The pause is where the backup happens.' },
        ],
        careful: [
          { s: CLUSTER, k: 'info', t: 'Back up Immich\'s Postgres. It runs in its own LXC, outside the cluster.' },
          { s: CLUSTER, k: 'ok', t: 'Sync. The migration runs and the new pod passes its readiness probe.', bark: 'media · immich deployed' },
          { end: 'Same pipeline as Kavita, one deliberate stop. If the migration had failed, I restore instead of hoping.' },
        ],
      },
    },
    {
      id: 'major',
      title: 'A major version',
      blurb: 'A new major release of Karakeep, the bookmark archiver. It is on the auto-deploy list, but majors are different.',
      stages: PIPELINE,
      steps: { start: [
        { s: CHANGE, k: 'info', t: 'Renovate opens a PR for a new major version of Karakeep. Labels: `dependencies`, `⚠️ major`.',
          why: 'Majors always get their own PR and a loud label, even for apps that deploy themselves.' },
        { s: CI, k: 'ok', t: 'CI: kustomize, helm and kubeconform ✓ · conventions ✓ · yamllint ✓' },
        { s: CI, k: 'info', t: 'render-diff shows more than a tag this time. If the manifests change shape, it is visible here, before anything deploys.' },
        { s: MERGE, k: 'wait', t: 'Not automerged: the automerge rule only covers minor, patch and digest updates. It waits for my review.' },
        { s: MERGE, k: 'ok', t: 'I read the upgrade notes and merge.' },
        { s: ARGO, k: 'ok', t: 'Karakeep is on the allow-list, so the merge is the deploy. There is no second click.' },
        { s: CLUSTER, k: 'ok', t: 'The new version comes up and passes its readiness probe.', bark: 'apps · karakeep deployed' },
        { end: 'For an auto-deploying app, the PR review is the only gate, so that is where the care goes.' },
      ] },
    },
    {
      id: 'newapp',
      title: 'I add a new app',
      blurb: 'A new app directory, written quickly. The repo has opinions about it.',
      stages: PIPELINE,
      steps: { start: [
        { s: CHANGE, k: 'info', t: 'I add `kubernetes/apps/apps/notes/` with a Deployment, a Service and an Ingress, and push a branch.',
          why: 'A new directory is a new app. An ApplicationSet turns every app directory into an Argo CD Application; nobody writes one by hand.' },
        { s: CI, k: 'fail', t: 'conventions FAIL (images): `notes` uses `:latest`.',
          why: 'Renovate cannot see a floating tag, so this app would never get an update PR.' },
        { s: CI, k: 'fail', t: 'conventions FAIL (ingress): the Ingress has no TLS block or cluster-issuer annotation.' },
        { s: CI, k: 'warn', t: 'conventions WARN (workloads): no readiness probe, no resource limits.',
          why: 'Argo CD and the uptime checker both trust readiness. Without a probe, the pod is "Healthy" the instant it starts.' },
        { s: CHANGE, k: 'info', t: 'I pin the image tag, add TLS, a readiness probe and limits, and push again.' },
        { s: CI, k: 'ok', t: 'CI: kustomize, helm and kubeconform ✓ · conventions ✓ · yamllint ✓' },
        { s: MERGE, k: 'ok', t: 'I merge.' },
        { s: ARGO, k: 'info', t: 'Within about 3 minutes the ApplicationSet finds the new directory and creates the `notes` Application.' },
        { s: ARGO, k: 'wait', t: 'New apps are not on the allow-list, so it waits OutOfSync for its first Sync.', bark: 'apps · notes OutOfSync' },
        { s: CLUSTER, k: 'ok', t: 'I click Sync. It comes up on the tailnet only, with a real certificate from cert-manager.' },
        { end: 'The rules were written down before CI checked them. The check is what makes them stick, for me and for AI coding tools working in the repo.' },
      ] },
    },
    {
      id: 'handedit',
      title: 'A quick fix in the Argo UI',
      blurb: 'In a hurry, I try to skip git once.',
      stages: PIPELINE,
      steps: { start: [
        { s: ARGO, k: 'info', t: 'Immich is OutOfSync and I want it to stop asking. In the Argo CD UI, I click Enable Auto-Sync on the `immich` Application.' },
        { s: ARGO, k: 'fail', t: 'The ApplicationSet owns that Application. My edit triggers its reconcile, which puts it back as git describes it within a second.',
          why: 'The toggle appears not to save. That is the design: auto-sync is granted in one file in git, and nowhere else.' },
        { s: CHANGE, k: 'info', t: 'The real way is a PR that adds the app to the allow-list in `apps.yaml`, with Renovate\'s automerge rule checked in the same change, then re-applying `apps.yaml`.' },
        { end: 'For Immich I won\'t, for the reason in the Immich scenario. But if I did, there would be a commit saying so.' },
      ] },
    },
    {
      id: 'outage',
      title: 'Replay: a 502 I caused',
      blurb: 'December 2026. The Cloudflare tunnel was configured by hand in the dashboard, and I wanted it in OpenTofu like everything else.',
      stages: ['Import', 'Plan', 'Apply', 'Live'],
      steps: {
        start: [
          { s: 0, k: 'ok', t: 'I import the existing tunnel and its routes into OpenTofu. The import succeeds.' },
          { s: 1, k: 'warn', t: '`tofu plan`: 1 to change.',
            why: 'Right after an import, the code is supposed to describe what already exists. The plan should be empty.' },
          { s: 1, k: 'wait', choice: { q: 'The import worked and the plan wants to change one resource. What do you do?',
            opts: [['Apply it', 'apply'], ['Read the diff first', 'read']] } },
        ],
        apply: [
          { s: 2, k: 'info', t: 'I apply, by hand (OpenTofu never runs from CI here). The tunnel config is one resource that owns the whole list of routes, so OpenTofu makes the dashboard match my code exactly.' },
          { s: 3, k: 'fail', t: 'Two hosts start returning 502: Argo CD and the Immich share links.',
            why: 'Their routes had No TLS Verify switched on in the dashboard, because the origin behind them presents a certificate the tunnel can\'t validate. My code didn\'t have that setting.' },
          { s: 3, k: 'info', t: 'The push relay is fine. Its route never needed the setting.' },
          { s: 3, k: 'ok', t: 'Fix: turn the setting back on in the dashboard, then model it in code as an optional per-route `no_tls_verify` flag.' },
          { end: 'This is what I did. The lesson I\'d give at work: after an import, the first plan must be empty. Any diff means the code doesn\'t describe reality yet, and applying it isn\'t adoption, it\'s a change.' },
        ],
        read: [
          { s: 1, k: 'info', t: 'The diff: two routes lose `no_tls_verify`. The dashboard has it switched on; my code doesn\'t have the setting at all.' },
          { s: 1, k: 'ok', t: 'Add an optional per-route `no_tls_verify` flag. Plan again: 0 to add, 0 to change, 0 to destroy.' },
          { s: 2, k: 'ok', t: 'Applying now changes nothing. The code describes reality, so the import is really done.' },
          { s: 3, k: 'ok', t: 'Every host keeps working.' },
          { end: 'This is what I should have done the first time, and what I did when I later reorganised the same files: `moved` blocks, and no apply until the plan read 0, 0, 0.' },
        ],
      },
    },
  ];

  const $ = (id) => document.getElementById(id);
  const picker = $('hl-picker'), blurb = $('hl-blurb'), track = $('hl-track'), log = $('hl-log');
  const choiceBox = $('hl-choice'), choiceQ = $('hl-choice-q'), choiceOpts = $('hl-choice-opts');
  const endBox = $('hl-end'), nextBtn = $('hl-next'), restartBtn = $('hl-restart');
  const bark = $('hl-bark'), barkText = $('hl-bark-text');

  const ICON = { ok: '✓', fail: '✕', warn: '!', wait: '…', info: '•' };
  const LABEL = { ok: 'passed', fail: 'failed', warn: 'warning', wait: 'waiting', info: 'in progress' };

  let sc, queue, idx, states, current, barkTimer;

  // Text with `code` spans, built without innerHTML.
  function rich(el, text) {
    text.split('`').forEach((part, i) => {
      if (!part) return;
      if (i % 2) { const c = document.createElement('code'); c.textContent = part; el.append(c); }
      else el.append(part);
    });
    return el;
  }

  function renderTrack() {
    track.replaceChildren(...sc.stages.map((name, i) => {
      const li = document.createElement('li');
      const st = states[i];
      li.className = 'hl-node' + (st ? ' is-' + st : '') + (i === current ? ' is-current' : '');
      const dot = document.createElement('span');
      dot.className = 'hl-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = st ? ICON[st] : '';
      const label = document.createElement('span');
      label.className = 'hl-node-name';
      label.textContent = name;
      li.append(dot, label);
      if (st) {
        const sr = document.createElement('span');
        sr.className = 'visually-hidden';
        sr.textContent = ' (' + LABEL[st] + ')';
        li.append(sr);
      }
      if (i === current) li.setAttribute('aria-current', 'step');
      return li;
    }));
  }

  function addLog(step) {
    const li = document.createElement('li');
    li.className = 'hl-line is-' + step.k;
    const tag = document.createElement('span');
    tag.className = 'hl-tag';
    tag.textContent = ICON[step.k] + ' ' + sc.stages[step.s];
    const body = rich(document.createElement('span'), step.t);
    body.className = 'hl-text';
    li.append(tag, body);
    if (step.why) {
      const why = rich(document.createElement('span'), step.why);
      why.className = 'hl-why';
      li.append(why);
    }
    log.append(li);
    li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function showBark(text) {
    barkText.textContent = text;
    bark.hidden = false;
    bark.classList.remove('is-in');
    void bark.offsetWidth; // restart the animation
    bark.classList.add('is-in');
    clearTimeout(barkTimer);
    barkTimer = setTimeout(() => { bark.hidden = true; }, 4500);
  }

  function finish(text) {
    endBox.replaceChildren(rich(document.createElement('p'), text));
    const more = document.createElement('p');
    more.className = 'hl-more';
    const nextSc = SCENARIOS[(SCENARIOS.indexOf(sc) + 1) % SCENARIOS.length];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hl-btn';
    b.textContent = 'Next: ' + nextSc.title + ' →';
    b.addEventListener('click', () => select(nextSc.id, true));
    more.append(b);
    endBox.append(more);
    endBox.hidden = false;
    nextBtn.disabled = true;
    current = -1;
    renderTrack();
  }

  function step() {
    if (idx >= queue.length) return;
    const st = queue[idx++];
    if (st.end) { finish(st.end); return; }
    // A failed stage stays red until it passes; a warning doesn't hide the failure.
    if (!(states[st.s] === 'fail' && st.k === 'warn')) states[st.s] = st.k;
    current = st.s;
    if (st.t) addLog(st);
    if (st.bark) showBark(st.bark);
    if (st.choice) {
      choiceQ.textContent = st.choice.q;
      choiceOpts.replaceChildren(...st.choice.opts.map(([label, branch]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hl-btn';
        b.textContent = label;
        b.addEventListener('click', () => choose(label, branch));
        return b;
      }));
      choiceBox.hidden = false;
      nextBtn.disabled = true;
      choiceOpts.firstChild.focus({ preventScroll: true });
    }
    renderTrack();
  }

  function choose(label, branch) {
    choiceBox.hidden = true;
    const li = document.createElement('li');
    li.className = 'hl-line is-you';
    li.textContent = 'You chose: ' + label;
    log.append(li);
    queue = queue.slice(0, idx).concat(sc.steps[branch]);
    nextBtn.disabled = false;
    step();
    nextBtn.focus({ preventScroll: true });
  }

  function select(id, focus) {
    sc = SCENARIOS.find((x) => x.id === id);
    queue = sc.steps.start.slice();
    idx = 0;
    states = sc.stages.map(() => null);
    current = -1;
    log.replaceChildren();
    choiceBox.hidden = true;
    endBox.hidden = true;
    bark.hidden = true;
    nextBtn.disabled = false;
    blurb.textContent = sc.blurb;
    for (const b of picker.children) b.setAttribute('aria-pressed', String(b.dataset.id === id));
    step();
    if (focus) nextBtn.focus({ preventScroll: true });
  }

  SCENARIOS.forEach((x) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hl-pick' + (x.id === 'outage' ? ' hl-pick--replay' : '');
    b.dataset.id = x.id;
    b.textContent = x.title;
    b.addEventListener('click', () => select(x.id, true));
    picker.append(b);
  });
  nextBtn.addEventListener('click', step);
  restartBtn.addEventListener('click', () => select(sc.id, true));

  select('kavita', false);
})();
