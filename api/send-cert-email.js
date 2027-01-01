'use strict';

/**
 * POST /api/send-cert-email
 * Body: { to, recipientName, title, nominal, dateFrom, dateTo, filename, pdfBase64, colors }
 *
 * Sends a styled HTML email with the generated A5 PDF certificate attached via Resend.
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

function buildEmailHtml({ recipientName, title, nominal, dateFrom, dateTo, colors }) {
  const dark  = /^#[0-9a-f]{6}$/i.test(colors?.dark)  ? colors.dark  : '#383f0c';
  const card  = /^#[0-9a-f]{6}$/i.test(colors?.card)  ? colors.card  : '#57601f';
  const light = /^#[0-9a-f]{6}$/i.test(colors?.light) ? colors.light : '#c4d18b';

  const greeting = recipientName
    ? `Вітаємо, <strong>${escHtml(recipientName)}</strong>!`
    : 'Вітаємо!';

  const certSubject = title
    ? `${escHtml(title)} · ${escHtml(nominal)}`
    : `Номінал ${escHtml(nominal)}`;

  return `<!DOCTYPE html>
<html lang="uk">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#f4f3ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1e2022;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f3ef;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:${dark};padding:28px 24px;text-align:center;">
              <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${light};opacity:0.9;">Студія масажу у Миколаєві</div>
              <div style="font-size:28px;font-weight:800;letter-spacing:1.5px;color:${light};margin-top:6px;">ЧАС ДЛЯ СЕБЕ</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 26px 22px;">
              <p style="margin:0 0 14px;font-size:16px;line-height:1.55;">${greeting}</p>
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#44484d;">
                Надсилаємо вам подарунковий сертифікат студії масажу <strong>«Час для себе»</strong>. Готовий PDF-файл для друку або показу з телефону прикріплений до цього листа.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${light};border:1.5px solid ${card};border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:${dark};opacity:0.8;font-weight:700;">Ваш сертифікат</div>
                    <div style="font-size:20px;font-weight:800;color:${dark};margin-top:4px;">${certSubject}</div>
                    <div style="font-size:13px;color:${dark};margin-top:8px;">Дійсний: <strong>${escHtml(dateFrom)} — ${escHtml(dateTo)}</strong></div>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding:4px 0 10px;">
                    <a href="https://t.me/pro_telo_niko" style="display:inline-block;background:${dark};color:${light};text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:10px;">Записатися на сеанс</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#f8f8f6;padding:16px 24px;text-align:center;font-size:12px;color:#7a7f85;border-top:1px solid #eceae4;">
              Студія масажу «Час для себе» · <a href="https://chas.mk.ua" style="color:${dark};text-decoration:none;font-weight:600;">chas.mk.ua</a> · +380 99 633-51-97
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

  const { to, recipientName, title, nominal, dateFrom, dateTo, filename, pdfBase64, colors } = req.body || {};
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

    const html = buildEmailHtml({ recipientName, title, nominal, dateFrom, dateTo, colors });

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
        attachments: [{ filename: finalName, content: pdfBase64 }],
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
