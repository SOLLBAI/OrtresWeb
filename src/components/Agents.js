// 02 · Bring your own subscription: what Ortres connects to, as a row of agent logos (logos in public/agents/).
const AGENTS = [
  ['claude', 'Claude Code'],
  ['codex', 'Codex'],
  ['cursor', 'Cursor'],
  ['opencode', 'OpenCode'],
  ['grok', 'Grok'],
  ['antigravity', 'Antigravity'],
];

const pill = ([id, name]) => `<li><img src="./agents/${id}.svg" alt="" width="20" height="20">${name}</li>`;

export const Agents = () => `<section class="block agents" id="agents" aria-labelledby="agents-h">
      <p class="lbl"><span class="num">02</span>Bring your own subscription</p>
      <h2 id="agents-h">Connect the agents <span class="dim">you already pay for.</span></h2>
      <p class="sub">Ortres runs each agent's own CLI and signs in with your account. No tokens resold.</p>
      <ul class="alist">
        ${AGENTS.map(pill).join('\n        ')}
      </ul>
      <p class="amore">Also works with Kiro, Pi, Muse Code and fx</p>
    </section>`;
