'use strict';

/**
 * POST /api/send-cert-email
 * Body: { to, recipientName, title, nominal, dateFrom, dateTo, filename, pdfBase64, previewBase64, colors }
 *
 * Sends a styled HTML email in the certificate's palette with an inline certificate preview
 * (framed by radial rays) and the A5 PDF certificate attached via Resend.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM = process.env.RESEND_FROM || 'Час для себе <certificate@chas.mk.ua>';

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function buildEmailHtml({ recipientName, title, nominal, dateFrom, dateTo, colors, hasPreview }) {
  const dark  = /^#[0-9a-f]{6}$/i.test(colors?.dark)  ? colors.dark  : '#383f0c';
  const card  = /^#[0-9a-f]{6}$/i.test(colors?.card)  ? colors.card  : '#57601f';
  const light = /^#[0-9a-f]{6}$/i.test(colors?.light) ? colors.light : '#c4d18b';
  const lRgb  = hexToRgb(light);
  const cRgb  = hexToRgb(card);

  const greeting = recipientName
    ? `Вітаємо, <strong>${escHtml(recipientName)}</strong>!`
    : 'Вітаємо!';

  const certSubject = title
    ? `${escHtml(title)} · ${escHtml(nominal)}`
    : `Номінал ${escHtml(nominal)}`;

  // Radial glow + subtle rays behind the certificate image (100% Gmail/iOS compatible)
  const raysBg = [
    `radial-gradient(circle at 50% 48%, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.34) 0%, rgba(${cRgb.r},${cRgb.g},${cRgb.b},0.22) 38%, ${dark} 74%)`,
    `conic-gradient(from 0deg at 50% 48%, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 0deg 10deg, transparent 10deg 24deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 24deg 34deg, transparent 34deg 48deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 48deg 58deg, transparent 58deg 72deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 72deg 82deg, transparent 82deg 96deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 96deg 106deg, transparent 106deg 120deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 120deg 130deg, transparent 130deg 144deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 144deg 154deg, transparent 154deg 168deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 168deg 178deg, transparent 178deg 192deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 192deg 202deg, transparent 202deg 216deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 216deg 226deg, transparent 226deg 240deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 240deg 250deg, transparent 250deg 264deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 264deg 274deg, transparent 274deg 288deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 288deg 298deg, transparent 298deg 312deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 312deg 322deg, transparent 322deg 336deg, rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.10) 336deg 346deg, transparent 346deg 360deg)`,
  ].join(', ');

  const previewBlock = hasPreview
    ? `<img src="cid:cert-preview" alt="Подарунковий сертифікат Час для себе" width="300" style="display:block;width:300px;max-width:100%;height:auto;margin:0 auto;border-radius:16px;border:2px solid rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.45);box-shadow:0 22px 50px rgba(0,0,0,0.45),0 0 42px rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.28);" />`
    : `<div style="display:inline-block;padding:24px 32px;background:${card};border:2px solid ${light};border-radius:16px;color:${light};font-size:22px;font-weight:800;">${certSubject}</div>`;

  return `<!DOCTYPE html>
<html lang="uk">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:${dark};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:${light};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${dark};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${dark};border:1.5px solid rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.28);border-radius:22px;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,0.35);">
          <!-- Centered Header -->
          <tr>
            <td style="background:${light};padding:22px 24px;text-align:center;">
              <div style="font-size:28px;font-weight:900;letter-spacing:2px;color:${dark};line-height:1.1;">ЧАС ДЛЯ СЕБЕ</div>
              <div style="font-size:12px;letter-spacing:2.5px;text-transform:uppercase;color:${dark};opacity:0.78;margin-top:5px;">студія масажу · chas.mk.ua</div>
            </td>
          </tr>

          <!-- Certificate with Rays -->
          <tr>
            <td align="center" style="background-color:${dark};background-image:${raysBg};padding:36px 20px 30px;text-align:center;">
              ${previewBlock}
            </td>
          </tr>

          <!-- Caption & Details -->
          <tr>
            <td style="padding:8px 28px 28px;text-align:center;">
              <p style="margin:0 0 10px;font-size:18px;line-height:1.45;color:${light};">${greeting}</p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:${light};opacity:0.9;">
                Вам надіслали подарунковий сертифікат студії масажу <strong>«Час для себе»</strong> — <strong>${certSubject}</strong>.
                <br />Дійсний: <strong>${escHtml(dateFrom)} — ${escHtml(dateTo)}</strong>
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
                <tr>
                  <td align="center">
                    <a href="https://t.me/pro_telo_niko" style="display:inline-block;background:${light};color:${dark};text-decoration:none;font-weight:800;font-size:15px;padding:13px 28px;border-radius:11px;box-shadow:0 6px 18px rgba(0,0,0,0.22);">Записатися на сеанс</a>
                  </td>
                </tr>
              </table>

              <div style="font-size:12px;line-height:1.5;color:${light};opacity:0.75;border-top:1px solid rgba(${lRgb.r},${lRgb.g},${lRgb.b},0.22);padding-top:14px;">
                📎 Оригінал сертифіката у форматі <strong>PDF</strong> прикріплений до цього листа — його можна роздрукувати або показати з телефону.
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:rgba(0,0,0,0.22);padding:14px 20px;text-align:center;font-size:12px;color:${light};opacity:0.75;">
              Студія масажу «Час для себе» · <a href="https://chas.mk.ua" style="color:${light};text-decoration:underline;">chas.mk.ua</a> · +380 99 633-51-97
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  if (!RESEND_API_KEY) {
    return res.status(500).json({ ok: false, error: 'RESEND_API_KEY не налаштований на сервері' });
  }

  const { to, recipientName, title, nominal, dateFrom, dateTo, filename, pdfBase64, previewBase64, colors } = req.body || {};
  const cleanTo = String(to || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    return res.status(400).json({ ok: false, error: 'Вкажіть коректний Email отримувача' });
  }
  if (!pdfBase64) {
    return res.status(400).json({ ok: false, error: 'Відсутній PDF файл' });
  }

  try {
    const pdfBuf = Buffer.from(pdfBase64, 'base64');
    if (pdfBuf.length < 100 || pdfBuf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return res.status(400).json({ ok: false, error: 'Некоректний PDF файл' });
    }

    const safeName = String(filename || 'certificate.pdf')
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^\p{L}\p{N}._-]+/gu, '');
    const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : (safeName || 'certificate') + '.pdf';

    const subject = title
      ? `🎁 Подарунковий сертифікат «Час для себе» — ${title}`
      : `🎁 Подарунковий сертифікат «Час для себе» — ${nominal || ''}`.trim();

    const hasPreview = typeof previewBase64 === 'string' && previewBase64.length > 100;
    const html = buildEmailHtml({ recipientName, title, nominal, dateFrom, dateTo, colors, hasPreview });

    const attachments = [{ filename: finalName, content: pdfBase64 }];
    if (hasPreview) {
      attachments.push({
        filename: 'certificate-preview.jpg',
        content: previewBase64,
        content_id: 'cert-preview',
      });
    }

    const rRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [cleanTo],
        subject,
        html,
        attachments,
      }),
    });

    const rData = await rRes.json().catch(() => ({}));
    if (!rRes.ok) {
      console.error('[/api/send-cert-email] Resend error:', rData);
      return res.status(502).json({ ok: false, error: rData.message || 'Помилка Resend API' });
    }

    return res.status(200).json({ ok: true, id: rData.id });
  } catch (err) {
    console.error('[/api/send-cert-email] error:', err.message);
    return res.status(500).json({ ok: false, error: err.message });
  }
};
