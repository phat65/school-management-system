'use strict';

const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = this._initTransporter();
    this.expressApp = null;
  }

  // Render EJS templates from app
  setExpressApp(app) {
    this.expressApp = app;
  }

  // Initialization nodemailer transporter
  _initTransporter() {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_PORT == 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      return transporter;
    } catch (error) {
      console.error('Email Service Init Error:', error.message);
      return null;
    }
  }

  // Check email operation
  isEmailEnabled() {
    return (
      process.env.EMAIL_ENABLED === 'true' &&
      process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
    );
  }

  // Render email template from EJS views
  async renderTemplate(templateName, data = {}) {
    if (!this.expressApp) {
      throw new Error('Express app not initialized. Call setExpressApp(app) first.');
    }

    return new Promise((resolve, reject) => {
      this.expressApp.render(`components/${templateName}`, data, (err, html) => {
        if (err) {
          reject(new Error(`Error rendering template 'components/${templateName}': ${err.message}`));
        } else {
          resolve(html);
        }
      });
    });
  }

  // Send email to one person
  async sendEmail(to, subject, htmlContent, options = {}) {
    try {
      if (!this.isEmailEnabled()) {
        console.warn('Email service disabled. Email not sent to:', to);
        return { success: false, error: 'Email service disabled' };
      }

      if (!this.transporter) {
        console.error('Email transporter not initialized');
        return { success: false, error: 'Transporter not initialized' };
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: to,
        subject: subject,
        html: htmlContent,
        ...options
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      console.log(`-->Email send to ${to} | MessageID: ${result.messageId}`);
      
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error(`Error sending email to ${to}:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send email to some people
  async sendEmailBulk(recipients, subject, htmlContent, delayMs = 500, options = {}) {
    if (!this.isEmailEnabled()) {
      console.warn(`Email service disabled. Skipping bulk send to ${recipients.length} recipients.`);
      return [];
    }

    const results = [];

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      try {
        const result = await this.sendEmail(recipient.email, subject, htmlContent, options);
        
        results.push({
          email: recipient.email,
          name: recipient.name,
          success: result.success,
          messageId: result.messageId || null,
          error: result.error || null
        });

        // Set delay to avoid spam
        if (i < recipients.length - 1) {
          await this._sleep(delayMs);
        }
      } catch (error) {
        console.error(`Error in bulk send for ${recipient.email}:`, error.message);
        results.push({
          email: recipient.email,
          name: recipient.name,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }

  // Helper sleep function to avoid spam
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new EmailService();