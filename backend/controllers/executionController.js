// ================================================
// EXECUTION CONTROLLER — API logic
// ================================================
const executionEngine = require('../services/executionService');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const executionController = {
  /**
   * POST /api/workflows/:id/execute
   */
  /**
   * POST /api/workflows/:id/execute
   */
  async start(req, res) {
    try {
      const workflow_id = req.params.id;
      const { data } = req.body;
      const userId = req.user.id;
      
      const execution = await executionEngine.startExecution(workflow_id, data, userId);
      logger.success(`Execution #${execution.id} spawned by User #${userId}`);
      return successResponse(res, execution, 'Execution spawned successfully', 201);
    } catch (error) {
      logger.error('Failed to start execution:', error.message);
      return errorResponse(res, error.message);
    }
  },

  /**
   * GET /api/executions
   */
  async getAll(req, res) {
    try {
      const { my } = req.query;
      let executions = await executionEngine.getAllExecutions();
      
      // Filter by current user if requested (Module 3)
      if (my === 'true') {
        executions = executions.filter(ex => ex.triggered_by === req.user.id);
        // Map to employee-safe response
        executions = executions.map(ex => ({
          id: ex.id,
          status: ex.status,
          workflow_name: ex.workflow?.name,
          current_step: ex.current_step?.name,
          created_at: ex.created_at
        }));
      }

      return successResponse(res, executions, 'Executions fetched');
    } catch (error) {
      logger.error('Failed to fetch list of executions:', error.message);
      return errorResponse(res, 'Failed to fetch executions');
    }
  },

  /**
   * GET /api/executions/:id
   */
  async getExecution(req, res) {
    try {
      const execution = await executionEngine.getExecution(req.params.id);
      
      if (!execution) return errorResponse(res, 'Execution not found', 404);

      // Sanitize if employee is viewing their own (Module 3)
      if (execution.triggered_by === req.user.id && req.user.role !== 'ADMIN') {
        return successResponse(res, this.sanitizeForEmployee(execution), 'Execution trace fetched (Employee View)');
      }

      return successResponse(res, execution, 'Execution trace fetched');
    } catch (error) {
      logger.error('Failed to fetch execution:', error.message);
      return errorResponse(res, 'Failed to fetch execution trace');
    }
  },

  /**
   * Simplified view for employees (Module 3)
   */
  sanitizeForEmployee(execution) {
    return {
      id: execution.id,
      status: execution.status,
      workflow_name: execution.workflow?.name,
      submitted_at: execution.created_at,
      current_step: execution.current_step?.name,
      steps: execution.logs.map(log => ({
        step_name:     log.step?.name || log.status,
        status:        log.status,
        approver_name: log.approver_name,
        approver_role: log.approver_role,
        decision:      log.decision,
        completed_at:  log.timestamp
        // NO: decision_reason, evaluated_rules, approver_id
      }))
    };
  },

  /**
   * POST /api/executions/:id/cancel
   */
  async cancel(req, res) {
    try {
      const execution = await executionEngine.cancelExecution(req.params.id);
      return successResponse(res, execution, 'Execution cancelled');
    } catch (error) {
      logger.error('Failed to cancel execution:', error.message);
      return errorResponse(res, 'Failed to cancel execution');
    }
  },

  /**
   * POST /api/executions/:id/retry
   */
  async retry(req, res) {
    try {
      const execution = await executionEngine.retryExecution(req.params.id);
      return successResponse(res, execution, 'Execution retried');
    } catch (error) {
      logger.error('Failed to retry execution:', error.message);
      return errorResponse(res, error.message);
    }
  },

  /**
   * POST /api/executions/:id/submit-action
   */
  async submitAction(req, res) {
    try {
      const { data } = req.body;
      const execution = await executionEngine.submitAction(req.params.id, data, req.user.id);
      return successResponse(res, execution, 'Action submitted successfully');
    } catch (error) {
      logger.error('Failed to submit action:', error.message);
      return errorResponse(res, error.message);
    }
  },

  async approve(req, res) {
    try {
      const execution = await executionEngine.submitAction(req.params.id, { status: 'APPROVED' }, req.user.id);
      return successResponse(res, execution, 'Approved successfully');
    } catch (error) {
      return errorResponse(res, error.message);
    }
  },

  async reject(req, res) {
    try {
      const execution = await executionEngine.submitAction(req.params.id, { status: 'REJECTED' }, req.user.id);
      return successResponse(res, execution, 'Rejected successfully');
    } catch (error) {
      return errorResponse(res, error.message);
    }
  },

  /**
   * GET /api/executions/:id/logs
   */
  async getLogs(req, res) {
    try {
      const logs = await executionEngine.getExecutionLogs(req.params.id);
      return successResponse(res, logs, 'Execution logs fetched');
    } catch (error) {
      logger.error('Failed to fetch execution logs:', error.message);
      return errorResponse(res, 'Failed to fetch execution logs');
    }
  }
};

module.exports = executionController;
