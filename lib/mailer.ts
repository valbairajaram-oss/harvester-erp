import nodemailer from "nodemailer";

export async function sendOtpEmail(toEmail: string, otpCode: string, purpose: "password" | "pin") {
  const subject =
    purpose === "pin"
      ? "Harvester ERP — 4-Digit PIN રીસેટ OTP"
      : "Harvester ERP — પાસવર્ડ રીસેટ OTP";

  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="color: #15803d; margin-bottom: 8px;">🚜 Harvester ERP</h2>
      <p style="color: #374151; font-size: 15px;">તમારો ${purpose === "pin" ? "4-Digit PIN" : "પાસવર્ડ"} રીસેટ કરવા માટેનો OTP નીચે મુજબ છે:</p>
      <div style="background: #f0fdf4; border: 1px dashed #16a34a; padding: 16px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #166534; margin: 16px 0;">
        ${otpCode}
      </div>
      <p style="color: #6b7280; font-size: 13px;">આ OTP ૧૦ મિનિટ સુધી માન્ય રહેશે. જો તમે આ વિનંતી ન કરી હોય તો આ ઈમેલ અવગણો.</p>
    </div>
  `;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject,
      html,
    });
    return { sentVia: "smtp" as const };
  }

  console.log(`[DEV OTP EMAIL] To: ${toEmail} | Purpose: ${purpose} | OTP: ${otpCode}`);
  return { sentVia: "dev_console" as const, devOtp: otpCode };
}
