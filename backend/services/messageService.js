const prisma = require('../models');
const logger = require('../utils/logger');

/**
 * MESSAGE SERVICE (Phase 3 - Structural Fix)
 * Handles auto-filling of admin templates with real data
 */
const messageService = {
  /**
   * Generates a personalized message from a step template
   */
  async createStepMessage(executionId, stepId, data) {
    try {
      const step = await prisma.step.findUnique({ where: { id: stepId } });
      if (!step || !step.message_template) return null;

      let content = step.message_template;

      // 1. Get Triggered User info for placeholders
      const execution = await prisma.execution.findUnique({
        where: { id: executionId },
        include: { triggered_user: true }
      });

      const placeholders = {
        ...data,
        employee_name: execution?.triggered_user?.name || 'Employee',
        execution_id: executionId,
        current_time: new Date().toLocaleTimeString(),
        step_name: step.name
      };

      // 2. Simple regex replacement for {{key}}
      Object.keys(placeholders).forEach(key => {
        const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
        content = content.replace(regex, placeholders[key] || '');
      });

      // 3. Save to StepMessage table
      const msg = await prisma.stepMessage.create({
        data: {
          execution_id: executionId,
          step_id: stepId,
          role: step.assignee_role,
          user_id: step.assignee_user_id,
          content: content
        }
      });

      logger.info(`[Msg #${msg.id}] Created for Step: ${step.name}`);
      return msg;
    } catch (err) {
      logger.error('Error creating step message:', err.message);
      return null;
    }
  },

  async getMessagesForExecution(executionId) {
    return prisma.stepMessage.findMany({
      where: { execution_id: parseInt(executionId) },
      orderBy: { created_at: 'asc' }
    });
  }
};

module.exports = messageService;
