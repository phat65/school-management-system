'use strict';

const emailService = require('./emailService');
const db = require('../models');

class ScheduleEmailService {
  constructor() {
    this.emailService = emailService;
  }

  // Send email for create schedule
  async notifyScheduleCreated(scheduleId, scheduleData) {
    try {
      if (!this.emailService.isEmailEnabled()) {
        console.warn('Email service disabled. Schedule created notification not sent.');
        return { success: false, message: 'Email service disabled' };
      }

      // List recipients
      const recipients = await this._getScheduleRecipients(scheduleData);

      if (!recipients || recipients.length === 0) {
        console.warn('No recipients found for schedule:', scheduleId);
        return { success: false, message: 'No recipients found' };
      }

      const templateData = this._prepareScheduleData(scheduleData);

      // Send email for each person(render EJS)
      const results = [];
      const subject = `New Schedule: ${templateData.courseName}`;

      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        try {
          // Render template with recipient user
          const htmlContent = await this.emailService.renderTemplate('emailScheduleCreated', {
            recipientName: recipient.name,
            scheduleData: templateData
          });

          const result = await this.emailService.sendEmail(recipient.email, subject, htmlContent);
          
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: result.success,
            messageId: result.messageId || null,
            error: result.error || null
          });

          // Avoid spam
          if (i < recipients.length - 1) {
            await this._sleep(500);
          }
        } catch (error) {
          console.error(`Error sending to ${recipient.email}:`, error.message);
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: false,
            error: error.message
          });
        }
      }

      return {
        success: true,
        totalRecipients: recipients.length,
        sentCount: results.filter(r => r.success).length,
        failedCount: results.filter(r => !r.success).length
      };
    } catch (error) {
      console.error('Error notifying schedule created:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send email for update schedule
  async notifyScheduleUpdated(scheduleId, oldData, newData) {
    try {
      if (!this.emailService.isEmailEnabled()) {
        console.warn('Email service disabled. Schedule updated notification not sent.');
        return { success: false, message: 'Email service disabled' };
      }

      // Find data changed
      const changes = this._detectChanges(oldData, newData);

      if (Object.keys(changes).length === 0) {
        console.log('No changes detected, skipping notification');
        return { success: false, message: 'No changes detected' };
      }

      // List recipients
      const recipients = await this._getScheduleRecipients(newData);

      if (!recipients || recipients.length === 0) {
        console.warn('No recipients found for schedule:', scheduleId);
        return { success: false, message: 'No recipients found' };
      }

      // Set up data for template
      const templateData = this._prepareScheduleData(newData);

      // Send email for each person
      const results = [];
      const subject = `Changed Schedule: ${templateData.courseName}`;

      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        try {
          // Render template with recipient user
          const htmlContent = await this.emailService.renderTemplate('emailScheduleUpdated', {
            recipientName: recipient.name,
            scheduleData: templateData,
            changes: changes
          });

          // Send email
          const result = await this.emailService.sendEmail(recipient.email, subject, htmlContent);
          
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: result.success,
            messageId: result.messageId || null,
            error: result.error || null
          });

          // Setup delay
          if (i < recipients.length - 1) {
            await this._sleep(500);
          }
        } catch (error) {
          console.error(`Error sending to ${recipient.email}:`, error.message);
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: false,
            error: error.message
          });
        }
      }

      return {
        success: true,
        totalRecipients: recipients.length,
        sentCount: results.filter(r => r.success).length,
        failedCount: results.filter(r => !r.success).length,
        changes: changes
      };
    } catch (error) {
      console.error('Error notifying schedule updated:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send email for delete schedule
  async notifyScheduleDeleted(scheduleData) {
    try {
      if (!this.emailService.isEmailEnabled()) {
        console.warn('Email service disabled. Schedule deleted notification not sent.');
        return { success: false, message: 'Email service disabled' };
      }

      // List recipients
      const recipients = await this._getScheduleRecipients(scheduleData);

      if (!recipients || recipients.length === 0) {
        console.warn('No recipients found for schedule');
        return { success: false, message: 'No recipients found' };
      }

      // Setup data template
      const templateData = this._prepareScheduleData(scheduleData);

      // Send email for each person
      const results = [];
      const subject = `Deleted Schedule: ${templateData.courseName}`;

      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        try {
          // Render template with recipient user
          const htmlContent = await this.emailService.renderTemplate('emailScheduleDeleted', {
            recipientName: recipient.name,
            scheduleData: templateData
          });

          // Send email
          const result = await this.emailService.sendEmail(recipient.email, subject, htmlContent);
          
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: result.success,
            messageId: result.messageId || null,
            error: result.error || null
          });

          // Setup delay
          if (i < recipients.length - 1) {
            await this._sleep(500);
          }
        } catch (error) {
          console.error(`Error sending to ${recipient.email}:`, error.message);
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: false,
            error: error.message
          });
        }
      }

      return {
        success: true,
        totalRecipients: recipients.length,
        sentCount: results.filter(r => r.success).length,
        failedCount: results.filter(r => !r.success).length
      };
    } catch (error) {
      console.error('Error notifying schedule deleted:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send email notification when cancelled or restored
  async notifyScheduleToggled(scheduleId, scheduleData, dateStr, action) {
    try {
      if (!this.emailService.isEmailEnabled()) {
        console.warn(`Email service disabled. Schedule ${action} notification not sent.`);
        return { success: false, message: 'Email service disabled' };
      }

      // List recipients
      const recipients = await this._getScheduleRecipients(scheduleData);

      if (!recipients || recipients.length === 0) {
        console.warn(`No recipients found for schedule ${scheduleId}`);
        return { success: false, message: 'No recipients found' };
      }

      // Setup data template
      const templateData = this._prepareScheduleData(scheduleData);

      // Send email for each person
      const results = [];
      let actionText = 'RESTORED';
      if (action === 'cancelled') {
        actionText = 'CANCELLED';
      } else if (action === 'deleted') {
        actionText = 'DELETED';
      }
      const subject = `Schedule ${actionText}: ${templateData.courseName} on ${dateStr}`;

      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        try {
          // Render template with recipient user
          const htmlContent = await this.emailService.renderTemplate('emailScheduleToggled', {
            recipientName: recipient.name,
            scheduleData: templateData,
            dateStr: dateStr,
            action: action
          });

          const result = await this.emailService.sendEmail(recipient.email, subject, htmlContent);
          
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: result.success,
            messageId: result.messageId || null,
            error: result.error || null
          });

          if (i < recipients.length - 1) {
            await this._sleep(500);
          }
        } catch (error) {
          console.error(`Error sending to ${recipient.email}:`, error.message);
          results.push({
            email: recipient.email,
            name: recipient.name,
            success: false,
            error: error.message
          });
        }
      }

      return {
        success: true,
        action: action,
        date: dateStr,
        totalRecipients: recipients.length,
        sentCount: results.filter(r => r.success).length,
        failedCount: results.filter(r => !r.success).length
      };
    } catch (error) {
      console.error(`Error notifying schedule ${action}:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get list recipients for schedule
  async _getScheduleRecipients(scheduleData) {
    try {
      const recipients = [];

      // Get student of class (enrolled or completed)
      if (scheduleData.class_id) {
        const enrollments = await db.Enrollment.findAll({
          where: {
            class_id: scheduleData.class_id,
            enrollment_status: ['enrolled']
          },
          include: [
            {
              model: db.Students,
              as: 'student',
              attributes: ['student_code', 'user_id'],
              include: [
                {
                  model: db.Users,
                  as: 'user',
                  attributes: ['email', 'full_name']
                }
              ]
            }
          ]
        });

        console.log(`Found ${enrollments.length} active enrollments for class ${scheduleData.class_id}`);

        enrollments.forEach(enrollment => {
          if (enrollment.student && enrollment.student.user && enrollment.student.user.email) {
            recipients.push({
              email: enrollment.student.user.email,
              name: enrollment.student.user.full_name || 'Student'
            });
            console.log(`Student: ${enrollment.student.user.full_name} (${enrollment.student.user.email})`);
          } else {
            console.warn(`Missing user data for enrollment ${enrollment.enrollment_id}`);
          }
        });
      }

      // Get lecturer of this schedule
      if (scheduleData.lecturer_id) {
        const lecturer = await db.Lecturers.findByPk(scheduleData.lecturer_id, {
          include: [
            {
              model: db.Users,
              as: 'user',
              attributes: ['email', 'full_name']
            }
          ]
        });

        if (lecturer && lecturer.user && lecturer.user.email) {
          recipients.push({
            email: lecturer.user.email,
            name: lecturer.user.full_name || 'Lecturer'
          });
          console.log(`Lecturer: ${lecturer.user.full_name} (${lecturer.user.email})`);
        } else {
          console.warn(`Lecturer data incomplete for lecturer_id ${scheduleData.lecturer_id}`);
        }
      } else {
        console.warn('No lecturer_id provided in schedule data');
      }

      const uniqueRecipients = [];
      const seenEmails = new Set();

      recipients.forEach(recipient => {
        if (!seenEmails.has(recipient.email)) {
          seenEmails.add(recipient.email);
          uniqueRecipients.push(recipient);
        }
      });

      console.log(`Total unique recipients: ${uniqueRecipients.length}`);
      uniqueRecipients.forEach(r => {
        console.log(`   - ${r.name} (${r.email})`);
      });

      return uniqueRecipients;
    } catch (error) {
      console.error('Error getting schedule recipients:', error.message);
      console.error(error);
      return [];
    }
  }

  // Data schedule for template
  _prepareScheduleData(scheduleData) {
    return {
      schedule_id: scheduleData.schedule_id,
      courseName: scheduleData.course_name || 'Unknown',
      className: scheduleData.class_name || 'Unknown',
      dayOfWeek: scheduleData.day_of_week,
      startTime: scheduleData.start_time,
      endTime: scheduleData.end_time,
      room: scheduleData.room,
      building: scheduleData.building,
      campus: scheduleData.campus,
      scheduleType: scheduleData.schedule_type,
      isOnline: scheduleData.is_online,
      onlineMeetingUrl: scheduleData.online_meeting_url,
      effectiveFrom: scheduleData.effective_from,
      effectiveTo: scheduleData.effective_to,
      lecturer: scheduleData.instructor_name || scheduleData.lecturer_name || 'TBA'
    };
  }

  // Detect changes of 2 schedule versions
  _detectChanges(oldData, newData) {
    const changes = {};
    const fieldsToCheck = [
      'start_time',
      'end_time',
      'room',
      'building',
      'campus',
      'day_of_week',
      'schedule_type',
      'is_online',
      'online_meeting_url',
      'effective_from',
      'effective_to',
      'lecturer_id'
    ];

    fieldsToCheck.forEach(field => {
      if (oldData[field] !== newData[field]) {
        changes[this._getFieldLabel(field)] = `${oldData[field]} → ${newData[field]}`;
      }
    });

    return changes;
  }

  // Label for field
  _getFieldLabel(field) {
    const labels = {
      'start_time': 'Start time',
      'end_time': 'End time',
      'room': 'Classroom',
      'building': 'Department',
      'campus': 'Campus',
      'day_of_week': 'Day of Week',
      'schedule_type': 'Schedule type',
      'is_online': 'Class type',
      'online_meeting_url': 'Link meeting online',
      'effective_from': 'From',
      'effective_to': 'To',
      'lecturer_id': 'Lecturer'
    };
    return labels[field] || field;
  }

  // Delay execution to avoid email spam
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new ScheduleEmailService();