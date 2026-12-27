'use strict';

/**
 * POST /api/send-cert
 * Body: { chatId, filename, pdfBase64, caption }
 *
 * Sends the generated A5 PDF certificate directly to the Telegram chat via sendDocument.
 */

const BOT_TOKEN = process.env.BOT_TOKEN;

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  if (!BOT_TOKEN) {
    return res.status(500).json({ ok: false, error: 'BOT_TOKEN not configured' });
  }

  const { chatId, filename, pdfBase64, thumbBase64, caption } = req.body || {};
  if (!chatId || !pdfBase64) {
    return res.status(400).json({ ok: false, error: 'chatId and pdfBase64 are required' });
  }

  try {
    const safeName = String(filename || 'certificate.pdf')
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^\p{L}\p{N}._-]+/gu, '');
    const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : (safeName || 'certificate') + '.pdf';
    const pdfBuf = Buffer.from(pdfBase64, 'base64');

    // Quick sanity check that payload is a valid PDF
    if (pdfBuf.length < 100 || pdfBuf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return res.status(400).json({ ok: false, error: 'Invalid PDF payload' });
    }

    const form = new FormData();
    form.append('chat_id', String(chatId));
    if (caption) form.append('caption', String(caption));
    form.append('document', new Blob([pdfBuf], { type: 'application/pdf' }), finalName);

    // Attach JPEG thumbnail (<= 320x320) so Telegram shows a rich preview of the certificate
    if (thumbBase64) {
      const thumbBuf = Buffer.from(thumbBase64, 'base64');
      if (thumbBuf.length > 0 && thumbBuf.length <= 200 * 1024) {
        form.append('thumbnail', new Blob([thumbBuf], { type: 'image/jpeg' }), 'thumb.jpg');
      }
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`, {
      method: 'POST',
      body: form,
    });
    const tgData = await tgRes.json();

    if (!tgData.ok) {
      console.error('[/api/send-cert] Telegram sendDocument failed:', tgData.description);
      return res.status(502).json({ ok: false, error: tgData.description || 'Telegram API error' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[/api/send-cert] error:', err.message);
    return res.status(500).json({ ok: false, error: err.message });
  }
};
