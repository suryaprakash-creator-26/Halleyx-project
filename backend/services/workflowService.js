// ================================================
// WORKFLOW SERVICE — Core Engine CRUD
// ================================================
const prisma = require('../models');

const workflowService = {
  // ── Workflows ──────────────────────────────────
  async createWorkflow(data) {
    return prisma.workflow.create({ data });
  },

  async getWorkflows() {
    return prisma.workflow.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        start_step: true,
        _count: {
          select: { steps: true, executions: true }
        }
      }
    });
  },

  async getWorkflowById(id) {
    return prisma.workflow.findUnique({
      where: { id: parseInt(id) },
      include: {
        start_step: true,
        steps: {
          orderBy: { order: 'asc' },
          include: { rules: true }
        }
      }
    });
  },

  async updateWorkflow(id, data) {
    return prisma.workflow.update({
      where: { id: parseInt(id) },
      data
    });
  },

  async deleteWorkflow(id) {
    return prisma.workflow.delete({
      where: { id: parseInt(id) }
    });
  },

  // ── Steps ──────────────────────────────────────
  async createStep(workflowId, data) {
    return prisma.step.create({
      data: {
        ...data,
        workflow_id: parseInt(workflowId)
      }
    });
  },

  async getStepsByWorkflow(workflowId) {
    return prisma.step.findMany({
      where: { workflow_id: parseInt(workflowId) },
      orderBy: { order: 'asc' },
      include: { rules: true }
    });
  },

  async updateStep(id, data) {
    return prisma.step.update({
      where: { id: parseInt(id) },
      data
    });
  },

  async deleteStep(id) {
    return prisma.step.delete({
      where: { id: parseInt(id) }
    });
  },

  // ── Rules ──────────────────────────────────────
  async createRule(stepId, data) {
    return prisma.rule.create({
      data: {
        ...data,
        step_id: parseInt(stepId)
      }
    });
  },

  async getRulesByStep(stepId) {
    return prisma.rule.findMany({
      where: { step_id: parseInt(stepId) },
      orderBy: { priority: 'desc' }
    });
  },

  async deleteRule(id) {
    return prisma.rule.delete({
      where: { id: parseInt(id) }
    });
  }
};

module.exports = workflowService;
