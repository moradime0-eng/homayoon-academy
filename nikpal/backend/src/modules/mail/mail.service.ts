import { appLog } from '../../platform/logging/logger';

export interface MailMessage {
  to: string;
  subject: string;
  body: string;
}

export class MailService {
  async send(message: MailMessage): Promise<void> {
    appLog.info('Mail queued for future provider integration', { to: message.to, subject: message.subject });
  }
}

export const mailService = new MailService();
