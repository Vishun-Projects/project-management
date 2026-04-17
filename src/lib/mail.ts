import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendInvitationEmail(email: string, token: string, roleName: string) {
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/accept-invite/${token}`;

  const mailOptions = {
    from: `"Vishun - PM System" <${process.env.SMTP_FROM || 'noreply@wpsgp.in'}>`,
    to: email,
    subject: 'You have been invited to join Jira-Lite',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-bottom: 16px;">Welcome to Jira-Lite</h2>
        <p style="color: #374151; font-size: 16px; line-height: 1.5;">
          You have been invited to join the team as a <strong>${roleName}</strong>.
        </p>
        <div style="margin: 32px 0;">
          <a href="${inviteUrl}" 
             style="background-color: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block;">
            Accept Invitation
          </a>
        </div>
        <p style="color: #6b7280; font-size: 14px;">
          This invitation link will expire in 24 hours.
        </p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 32px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">
          If you didn't expect this invitation, you can safely ignore this email.
        </p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Message sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending invitation email:', error);
    throw error;
  }
}

export async function sendMfaEmail(email: string, otp: string) {
  const mailOptions = {
    from: `"Vishun - PM System" <${process.env.SMTP_FROM || 'noreply@wpsgp.in'}>`,
    to: email,
    subject: 'Verification Code - Jira-Lite MFA',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-bottom: 16px;">MFA Verification</h2>
        <p style="color: #374151; font-size: 16px; line-height: 1.5;">
          Use the code below to complete your login. This code is valid for 10 minutes.
        </p>
        <div style="margin: 32px 0; text-align: center;">
          <span style="font-size: 32px; font-weight: 700; color: #2563eb; letter-spacing: 4px; padding: 12px 24px; background: #f3f4f6; border-radius: 8px;">
            ${otp}
          </span>
        </div>
        <p style="color: #6b7280; font-size: 14px;">
          If you didn't attempt to log in, please secure your account immediately.
        </p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 32px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">
          Jira-Lite Enterprise Security
        </p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return info;
  } catch (error) {
    console.error('Error sending MFA email:', error);
    throw error;
  }
}
