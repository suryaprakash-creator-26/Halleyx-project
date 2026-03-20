// ================================================
// WORKFLOW CONTROLLER — Engine API logic
// ================================================
const workflowService = require('../services/workflowService');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const workflowController = {
  // ── Workflows ──────────────────────────────────
  async createWorkflow(req, res) {
    try {
      const { name, version, is_active, input_schema, start_step_id } = req.body;
      const workflow = await workflowService.createWorkflow({
        name,
        version: version ? parseInt(version) : undefined,
        is_active: is_active !== undefined ? Boolean(is_active) : undefined,
        input_schema,
        start_step_id: start_step_id ? parseInt(start_step_id) : undefined,
      });
      logger.success(`Created workflow: ${workflow.name}`);
      return successResponse(res, workflow, 'Workflow created successfully', 201);
    } catch (error) {
      logger.error('Failed to create workflow:', error.message);
      return errorResponse(res, 'Failed to create workflow');
    }
  },

  async getWorkflows(req, res) {
    try {
      const workflows = await workflowService.getWorkflows();
      return successResponse(res, workflows, 'Workflows fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch workflows:', error.message);
      return errorResponse(res, 'Failed to fetch workflows');
    }
  },

  async getWorkflowById(req, res) {
    try {
      const workflow = await workflowService.getWorkflowById(req.params.id);
      if (!workflow) return errorResponse(res, 'Workflow not found', 404);
      return successResponse(res, workflow, 'Workflow fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch workflow:', error.message);
      return errorResponse(res, 'Failed to fetch workflow');
    }
  },

  async updateWorkflow(req, res) {
    try {
      const { name, version, is_active, input_schema, start_step_id } = req.body;
      const data = {};
      if (name) data.name = name;
      if (version) data.version = parseInt(version);
      if (is_active !== undefined) data.is_active = Boolean(is_active);
      if (input_schema) data.input_schema = input_schema;
      if (start_step_id) data.start_step_id = parseInt(start_step_id);

      const workflow = await workflowService.updateWorkflow(req.params.id, data);
      logger.info(`Updated workflow ID #${workflow.id}`);
      return successResponse(res, workflow, 'Workflow updated successfully');
    } catch (error) {
      logger.error('Failed to update workflow:', error.message);
      if (error.code === 'P2025') return errorResponse(res, 'Workflow not found', 404);
      return errorResponse(res, 'Failed to update workflow');
    }
  },

  async deleteWorkflow(req, res) {
    try {
      await workflowService.deleteWorkflow(req.params.id);
      logger.info(`Deleted workflow ID #${req.params.id}`);
      return successResponse(res, null, 'Workflow deleted successfully');
    } catch (error) {
      logger.error('Failed to delete workflow:', error.message);
      if (error.code === 'P2025') return errorResponse(res, 'Workflow not found', 404);
      return errorResponse(res, 'Failed to delete workflow');
    }
  },

  // ── Steps ──────────────────────────────────────
  async createStep(req, res) {
    try {
      const { name, step_type, order, metadata, is_manual, assignee_role, message_template } = req.body;
      const step = await workflowService.createStep(req.params.id, {
        name,
        step_type,
        order: parseInt(order),
        metadata,
        is_manual: is_manual !== undefined ? Boolean(is_manual) : undefined,
        assignee_role,
        message_template
      });
      logger.success(`Added step '${step.name}' to workflow #${req.params.id}`);
      return successResponse(res, step, 'Step created successfully', 201);
    } catch (error) {
      logger.error('Failed to create step:', error.message);
      if (error.code === 'P2003') return errorResponse(res, 'Invalid workflow ID', 400);
      return errorResponse(res, 'Failed to create step');
    }
  },

  async getSteps(req, res) {
    try {
      const steps = await workflowService.getStepsByWorkflow(req.params.id);
      return successResponse(res, steps, 'Steps fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch steps:', error.message);
      return errorResponse(res, 'Failed to fetch steps');
    }
  },

  async updateStep(req, res) {
    try {
      const { name, step_type, order, metadata, is_manual, assignee_role, message_template } = req.body;
      const data = {};
      if (name) data.name = name;
      if (step_type) data.step_type = step_type;
      if (order) data.order = parseInt(order);
      if (metadata) data.metadata = metadata;
      if (is_manual !== undefined) data.is_manual = Boolean(is_manual);
      if (assignee_role) data.assignee_role = assignee_role;
      if (message_template !== undefined) data.message_template = message_template;

      const step = await workflowService.updateStep(req.params.id, data);
      logger.info(`Updated step ID #${step.id}`);
      return successResponse(res, step, 'Step updated successfully');
    } catch (error) {
      logger.error('Failed to update step:', error.message);
      if (error.code === 'P2025') return errorResponse(res, 'Step not found', 404);
      return errorResponse(res, 'Failed to update step');
    }
  },

  async deleteStep(req, res) {
    try {
      await workflowService.deleteStep(req.params.id);
      logger.info(`Deleted step ID #${req.params.id}`);
      return successResponse(res, null, 'Step deleted successfully');
    } catch (error) {
      logger.error('Failed to delete step:', error.message);
      if (error.code === 'P2025') return errorResponse(res, 'Step not found', 404);
      return errorResponse(res, 'Failed to delete step');
    }
  },

  // ── Rules ──────────────────────────────────────
  async createRule(req, res) {
    try {
      const { condition, next_step_id, priority } = req.body;
      const rule = await workflowService.createRule(req.params.id, {
        condition,
        next_step_id: next_step_id ? parseInt(next_step_id) : undefined,
        priority: priority ? parseInt(priority) : 0,
      });
      logger.success(`Added rule to step #${req.params.id}`);
      return successResponse(res, rule, 'Rule created successfully', 201);
    } catch (error) {
      logger.error('Failed to create rule:', error.message);
      if (error.code === 'P2003') return errorResponse(res, 'Invalid Step ID or Next Step ID', 400);
      return errorResponse(res, 'Failed to create rule');
    }
  },

  async getRules(req, res) {
    try {
      const rules = await workflowService.getRulesByStep(req.params.id);
      return successResponse(res, rules, 'Rules fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch rules:', error.message);
      return errorResponse(res, 'Failed to fetch rules');
    }
  },

  async deleteRule(req, res) {
    try {
      await workflowService.deleteRule(req.params.id);
      logger.info(`Deleted rule ID #${req.params.id}`);
      return successResponse(res, null, 'Rule deleted successfully');
    } catch (error) {
      logger.error('Failed to delete rule:', error.message);
      if (error.code === 'P2025') return errorResponse(res, 'Rule not found', 404);
      return errorResponse(res, 'Failed to delete rule');
    }
  }
};

module.exports = workflowController;
