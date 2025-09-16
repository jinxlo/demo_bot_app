const express = require('express');
const cors = require('cors');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

function simulateIngest(handle, site) {
    const now = new Date().toISOString();
    const chunks = [];
    if (handle) {
        chunks.push({ text: "BIO: We’re Damasco Tecno — electronics & appliances. Hours: Mon–Sat 9:00–18:00. Delivery & in‑store pickup available. WhatsApp: +58 000‑0000.", source_url: "https://instagram.com/" + handle.replace(/^@/, ''), source_type: "bio", ts: now });
        chunks.push({ text: "POST 2025-07-12 — Weekend promo: 30% off selected items. Visit our stores or DM us for details.", source_url: "https://instagram.com/p/ABC", source_type: "ig_post", ts: "2025-07-12T12:00:00Z" });
        chunks.push({ text: "POST 2025-04-01 — We deliver nationwide. Same‑day in Caracas before 1pm.", source_url: "https://instagram.com/p/DEF", source_type: "ig_post", ts: "2025-04-01T09:00:00Z" });
    }
    if (site) {
        try {
            const u = new URL(site);
            chunks.push({ text: "CONTACT: Main store — Av. Principal, Caracas. Phone: +58 555‑1212. Email: info@" + u.hostname, source_url: site + "/contact", source_type: "page", ts: now });
            chunks.push({ text: "FAQ: Pickup available at all branches. Delivery partners: MRW & local courier. Orders before 3pm ship same day.", source_url: site + "/faq", source_type: "page", ts: now });
        } catch (e) {
            console.error(e);
        }
    }
    return chunks;
}

app.post('/api/ingest', (req, res) => {
    const { handle, site } = req.body;
    const chunks = simulateIngest(handle, site);
    res.json({ chunks });
});

app.listen(port, () => {
    console.log(`Backend server listening at http://localhost:${port}`);
});
