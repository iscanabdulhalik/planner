const nodemailer = require('nodemailer');
const db = require('../database');

class EmailService {
  constructor() {
    this.transporter = null;
  }

  async loadConfig() {
    const smtpHost = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_host');
    const smtpPort = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_port');
    const smtpUser = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_user');
    const smtpPass = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_pass');
    const smtpFrom = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_from');
    const smtpSecure = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_secure');
    const smtpTls = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp_tls');

    if (!smtpHost?.value || !smtpPort?.value) {
      this.transporter = null;
      return false;
    }

    const config = {
      host: smtpHost.value,
      port: parseInt(smtpPort.value),
      secure: smtpSecure?.value === 'true'
    };

    // Auth is optional
    if (smtpUser?.value && smtpPass?.value) {
      config.auth = {
        user: smtpUser.value,
        pass: smtpPass.value
      };
    }

    // TLS options - skip certificate verification if needed
    if (smtpTls?.value === 'false') {
      config.tls = {
        rejectUnauthorized: false
      };
    }

    this.transporter = nodemailer.createTransport(config);
    this.fromAddress = smtpFrom?.value || smtpUser?.value || 'planner@localhost';
    return true;
  }

  async sendMail(to, subject, html) {
    if (!this.transporter) {
      const loaded = await this.loadConfig();
      if (!loaded) throw new Error('SMTP yapılandırması eksik');
    }
    return this.transporter.sendMail({ from: this.fromAddress, to, subject, html });
  }

  async testConnection() {
    if (!this.transporter) {
      const loaded = await this.loadConfig();
      if (!loaded) throw new Error('SMTP yapılandırması eksik');
    }
    return this.transporter.verify();
  }
}

module.exports = new EmailService();
