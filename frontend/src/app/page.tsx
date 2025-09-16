'use client';

import { useState, useRef, useEffect } from 'react';

export default function Home() {
  const [status, setStatus] = useState('Idle.');
  const [demoId, setDemoId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<{ text: string; who: string; sources: any[] }[]>([]);
  const [chatInputDisabled, setChatInputDisabled] = useState(true);
  const [sendButtonDisabled, setSendButtonDisabled] = useState(true);
  const [profileName, setProfileName] = useState('Demo not created');
  const [profileMeta, setProfileMeta] = useState('Enter a handle/URL and press Generate.');
  const [pfp, setPfp] = useState('IG');

  const igRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatBodyRef = useRef<HTMLDivElement>(null);

  const stepsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    stepsRef.current = ['s1', 's2', 's3', 's4', 's5'].map(id => document.getElementById(id) as HTMLDivElement);
  }, []);

  let KB: any[] = [];

  function markStep(i: number, state = 'done') {
    stepsRef.current[i]?.classList.add(state);
  }

  function resetSteps() {
    stepsRef.current.forEach(s => s?.classList.remove('done', 'warn'));
    setStatus('Idle.');
  }

  function randomId() {
    return Math.random().toString(36).slice(2, 10);
  }

  function setProfileCard(handle: string | null, site: string | null) {
    setProfileName(handle ? '@' + handle.replace(/^@/, '') : (new URL(site!)).hostname);
    setProfileMeta(
      [handle ? 'Instagram' : null, site ? 'Website' : null].filter(Boolean).join(' • ') + ' · One‑shot training'
    );
    setPfp(handle ? handle.replace(/^@/, '').slice(0, 2).toUpperCase() : 'WB');
  }

  function addMsg(text: string, who = 'bot', sources: any[] = []) {
    setChatMessages(prev => [...prev, { text, who, sources }]);
  }

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [chatMessages]);

  function tokenize(s: string) {
    return (s || '').toLowerCase().replace(/[^a-z0-9áéíóúüñ\s]/gi, ' ').split(/\s+/).filter(Boolean);
  }

  function retrieve(query: string, k = 5) {
    const q = tokenize(query);
    const scores = KB.map((doc, idx) => {
      const t = tokenize(doc.text);
      const setT = new Set(t);
      let overlap = 0;
      q.forEach(w => {
        if (setT.has(w)) overlap++;
      });
      const recency = doc.ts ? (Date.now() - new Date(doc.ts).getTime()) : 1e9;
      const recBoost = Math.max(0, 1 - (recency / (1000 * 60 * 60 * 24 * 365)));
      const score = overlap + recBoost;
      return { idx, score };
    });
    scores.sort((a, b) => b.score - a.score);
    return scores.slice(0, k).map(s => KB[s.idx]).filter(d => d && d.text);
  }

  function composeAnswer(question: string) {
    const docs = retrieve(question, 4);
    if (!docs.length || docs.every(d => tokenize(d.text).length < 3)) {
      return { answer: "I’m not seeing that in the public info from this demo. Please contact the business directly.", sources: [] };
    }
    const snippets = docs.map(d => d.text);
    let answer = "";
    const q = question.toLowerCase();
    if (/hour|hora|abren|cierran|open|close/.test(q)) {
      const h = snippets.find(s => /hour|horario|lun|mon|martes|wed|jue|fri|sat|sun|domingo|sábado|cerrado/i.test(s));
      if (h) answer = "Here are the hours I found: " + h.replace(/^BIO:\s*/, '').slice(0, 220);
    } else if (/deliver|env[ií]o|pickup|retiro|envia|ship/i.test(q)) {
      const d = snippets.find(s => /deliver|env[ií]o|pickup|retiro|a domicilio|env[ií]os nacionales/i.test(s));
      if (d) answer = d.slice(0, 260);
    }
    if (!answer) {
      answer = snippets[0].slice(0, 280);
    }
    const sources = docs.map(d => ({ label: (d.source_type === 'ig_post' ? 'IG Post' : d.source_type === 'bio' ? 'IG Bio' : d.source_type === 'page' ? 'Website' : 'Source'), url: d.source_url }));
    return { answer, sources };
  }

  function simulateIngest(handle: string | null, site: string | null) {
    const now = new Date().toISOString();
    const chunks: any[] = [];
    if (handle) {
      chunks.push({ text: "BIO: We’re Damasco Tecno — electronics & appliances. Hours: Mon–Sat 9:00–18:00. Delivery & in‑store pickup available. WhatsApp: +58 000‑0000.", source_url: "https://instagram.com/" + handle.replace(/^@/, ''), source_type: "bio", ts: now });
      chunks.push({ text: "POST 2025-07-12 — Weekend promo: 30% off selected items. Visit our stores or DM us for details.", source_url: "https://instagram.com/p/ABC", source_type: "ig_post", ts: "2025-07-12T12:00:00Z" });
      chunks.push({ text: "POST 2025-04-01 — We deliver nationwide. Same‑day in Caracas before 1pm.", source_url: "https://instagram.com/p/DEF", source_type: "ig_post", ts: "2025-04-01T09:00:00Z" });
    }
    if (site) {
      const u = new URL(site);
      chunks.push({ text: "CONTACT: Main store — Av. Principal, Caracas. Phone: +58 555‑1212. Email: info@" + u.hostname, source_url: site + "/contact", source_type: "page", ts: now });
      chunks.push({ text: "FAQ: Pickup available at all branches. Delivery partners: MRW & local courier. Orders before 3pm ship same day.", source_url: site + "/faq", source_type: "page", ts: now });
    }
    return chunks;
  }

  async function handleStart() {
    resetSteps();
    const ig = igRef.current?.value.trim();
    const site = urlRef.current?.value.trim();
    if (!ig && !site) {
      setStatus('<span class="error">Please enter an Instagram handle or a Website URL.</span>');
      markStep(0, 'warn');
      return;
    }
    setDemoId(randomId());
    setStatus('Validating…');
    markStep(0);
    setTimeout(() => {
      setStatus('Collecting public content…');
      markStep(1);
      setProfileCard(ig || 'demo', site || '');
      setTimeout(() => {
        setStatus('Extracting key facts (hours, delivery, locations)…');
        markStep(2);
        setTimeout(() => {
          KB = simulateIngest(ig || 'damascotecno', site || '');
          setStatus('<span class="success">Training small knowledge base…</span>');
          markStep(3);
          setTimeout(() => {
            setStatus(`<span class="success">Ready · Demo ID ${demoId}</span>`);
            markStep(4);
            setChatInputDisabled(false);
            setSendButtonDisabled(false);
            addMsg('Hi! I’m a one‑time demo assistant trained from public info. Ask me about hours, delivery, or locations.', 'bot');
          }, 900);
        }, 900);
      }, 1000);
    }, 500);
  }

  function handleSend() {
    const q = chatInputRef.current?.value.trim();
    if (!q) return;
    addMsg(q, 'user');
    if (chatInputRef.current) {
      chatInputRef.current.value = '';
    }
    setTimeout(() => {
      const { answer, sources } = composeAnswer(q);
      addMsg(answer, 'bot', sources);
    }, 400);
  }

  function handleChatInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      handleSend();
    }
  }

  return (
    <div className="container">
      <header>
        <div className="brand">
          <div className="logo">N</div>
          <div>
            <div className="title">Nulu AI — One‑Shot Demo Trainer</div>
            <div style={{ color: 'var(--muted)', fontSize: '12px' }}>Turn a public Instagram/website into a temporary demo chatbot.</div>
          </div>
        </div>
        <div className="pill">No login required · Public data only</div>
      </header>

      <main className="grid">
        <section className="card">
          <div className="hero">
            <h1>Spin up a demo in under a minute</h1>
            <p>Enter an Instagram handle <em>or</em> a website URL. We’ll fetch public info once, build a tiny knowledge base, and launch a demo chat.</p>
          </div>
          <div className="panel">
            <div className="input-row">
              <div className="field">
                <label htmlFor="ig">Instagram handle (Business/Creator)</label>
                <input id="ig" type="text" placeholder="@yourbusiness or yourbusiness" ref={igRef} />
              </div>
              <div className="field">
                <label htmlFor="url">Website (optional)</label>
                <input id="url" type="url" placeholder="https://example.com" ref={urlRef} />
              </div>
              <button className="btn" id="btnStart" onClick={handleStart}>Generate Demo</button>
            </div>
            <div className="hint">Tip: For an instant mock preview, try <code>@damascotecno</code> and/or <code>https://www.example.com</code>.</div>

            <div className="divider"></div>
            <div className="steps" id="steps">
              <div className="step" id="s1">① Validate input</div>
              <div className="step" id="s2">② Collect content</div>
              <div className="step" id="s3">③ Extract facts</div>
              <div className="step" id="s4">④ Train demo</div>
              <div className="step" id="s5">⑤ Ready</div>
            </div>
            <div className="status" id="status" dangerouslySetInnerHTML={{ __html: status }}></div>
          </div>
        </section>

        <section className="card">
          <div className="chat-wrap">
            <div className="chat-header">
              <div className="profile">
                <div className="pfp" id="pfp">{pfp}</div>
                <div>
                  <div id="profileName" style={{ fontWeight: 700 }}>{profileName}</div>
                  <div id="profileMeta" style={{ fontSize: '12px', color: 'var(--muted)' }}>{profileMeta}</div>
                </div>
              </div>
              <div className="badge">Demo: Trained once from public info</div>
            </div>
            <div className="chat-body" id="chatBody" ref={chatBodyRef}>
              {chatMessages.length === 0 ? (
                <div className="empty">No messages yet. Ask about hours, delivery, locations, services, or promos.</div>
              ) : (
                chatMessages.map((msg, i) => (
                  <div key={i} className={`msg ${msg.who}`}>
                    {msg.text}
                    {msg.sources.length > 0 && (
                      <div className="sources">
                        {msg.sources.slice(0, 3).map((s, j) => (
                          <span key={j} className="chip" title={s.url || ''}>{s.label}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="chat-input">
              <input id="chatInput" type="text" placeholder="Ask the demo assistant… (e.g., Do you deliver? What are your hours?)" disabled={chatInputDisabled} ref={chatInputRef} onKeyDown={handleChatInputKeyDown} />
              <button className="btn" id="btnSend" disabled={sendButtonDisabled} onClick={handleSend}>Send</button>
            </div>
          </div>
          <div className="footer">
            <div>⚠️ This is a one‑time demo. Content may be incomplete.</div>
            <div>Want this in your DM/website? <a href="#">Contact sales</a></div>
          </div>
        </section>
      </main>
    </div>
  );
}