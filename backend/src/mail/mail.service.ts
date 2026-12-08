import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    if (host) {
      const port = Number(this.configService.get<string>('SMTP_PORT') ?? 587);
      const user = this.configService.get<string>('SMTP_USER');
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure:
          this.configService.get<string>('SMTP_SECURE') === 'true' ||
          port === 465,
        auth: user
          ? {
              user,
              pass: this.configService.get<string>('SMTP_PASS'),
            }
          : undefined,
      });
    } else {
      this.transporter = null;
    }
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    if (!this.transporter) {
      throw new Error('SMTP is not configured');
    }

    const from =
      this.configService.get<string>('SMTP_FROM') ??
      'no-reply@spinner-wheel.local';

    await this.transporter.sendMail({
      from,
      to,
      subject: 'Reset your password',
      text: `You requested a password reset for your account.\n\nReset your password using the link below (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: `<p>You requested a password reset for your account.</p><p><a href="${resetUrl}">Reset your password</a> (valid for 15 minutes).</p><p>If you did not request this, you can safely ignore this email.</p>`,
    });
  }
}
