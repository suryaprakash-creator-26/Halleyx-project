// ================================================
// EXECUTION ENGINE — Structural Fix (Phase 3)
// ================================================
const prisma = require('../models');
const { evaluateAllRules } = require('../utils/ruleEngine');
const logger = require('../utils/logger');
const messageService = require('./messageService');
const { sendDecisionNotification, sendForwardNotification } = require('./notificationService');

const executionEngine = {
  /**
   * Start a new workflow execution
   */
  async startExecution(workflowId, inputData, userId) {
    const workflow = await prisma.workflow.findUnique({
      where: { id: parseInt(workflowId) },
      include: { start_step: true }
    });

    if (!workflow) throw new Error('Workflow not found');
    if (!workflow.is_active) throw new Error('Workflow is currently inactive');
    if (!workflow.start_step_id) throw new Error('Workflow has no defined start step');

    // Create execution record
    const execution = await prisma.execution.create({
      data: {
        workflow_id: workflow.id,
        workflow_version: workflow.version,
        data: { ...inputData, employee_name: 'Unknown' }, // Internal enrichments
        current_step_id: workflow.start_step_id,
        status: 'in_progress',
        triggered_by: userId ? parseInt(userId) : null
      },
      include: { triggered_user: true }
    });

    // Update with real name
    if (execution.triggered_user) {
      await prisma.execution.update({
        where: { id: execution.id },
        data: { data: { ...inputData, employee_name: execution.triggered_user.name } }
      });
    }

    // Start running from start step (Iteration 0 handles input form)
    await this.processStep(execution.id, workflow.start_step_id, 0);
    
    return this.getExecution(execution.id);
  },

  /**
   * The core walker loop (Spec #5)
   */
  async processStep(executionId, stepId, iteration = 0) {
    const startTime = Date.now();

    // 1. Guard against infinite loops
    if (iteration >= 25) {
      return this.failExecution(executionId, 'Max iterations reached (potential infinite loop)');
    }

    // 2. Load execution and step
    const execution = await prisma.execution.findUnique({
      where: { id: parseInt(executionId) },
      include: { triggered_user: true, workflow: true }
    });
    
    if (!execution || ['completed', 'failed', 'cancelled'].includes(execution.status)) return;

    const step = await prisma.step.findUnique({
      where: { id: parseInt(stepId) },
      include: { rules: { orderBy: { priority: 'asc' }, include: { next_step: true } } }
    });

    if (!step) {
      return this.endWorkflow(execution.id, 'completed');
    }

    logger.info(`[Step Walker] Exec #${executionId} -> Node: ${step.name}`);

    // 3. GENERATE MESSAGE BOX (Spec #4/6)
    // Every step automatically gets its template filled
    await messageService.createStepMessage(execution.id, step.id, execution.data);

    // 4. Check if MANUAL step → pause and wait
    // Iteration 0 is the creation step (always progresses)
    if (step.is_manual && iteration > 0) { 
       await prisma.execution.update({
         where: { id: execution.id },
         data: { status: 'awaiting_approval', current_step_id: stepId }
       });
       
       await prisma.log.create({
         data: {
           execution_id: execution.id,
           step_id: stepId,
           status: 'awaiting_approval',
           approver_role: step.assignee_role,
           approver_id: step.assignee_user_id
         }
       });

       return; // PAUSE — wait for human decision
    }

    // 5. AUTO-EVALUATE RULES (The Brain)
    let nextStepId = null;
    let matchedRule = null;
    let result = { next_step_id: null, matched_rule: 'DEFAULT' };

    try {
      result = await evaluateAllRules(step.rules, execution.data);
      nextStepId = result.next_step_id;
      matchedRule = result.matched_rule;
    } catch (err) {
      return this.failExecution(execution.id, 'Rule Engine Error: ' + err.message);
    }

    // 6. Audit Logging (Spec # Audit Track)
    const duration = Date.now() - startTime;
    await prisma.log.create({
      data: {
        execution_id: execution.id,
        step_id: step.id,
        status: 'completed',
        approver_name: iteration === 0 ? execution.triggered_user?.name : 'RULE_ENGINE',
        approver_role: iteration === 0 ? 'EMPLOYEE' : 'SYSTEM',
        decision: nextStepId ? 'forwarded' : 'approved',
        decision_reason: `Matched: ${matchedRule}`,
        forwarded_to_step: nextStepId ? (step.rules.find(r => r.next_step_id === nextStepId)?.next_step?.name || 'Next Node') : 'END',
        duration_ms: duration
      }
    });

    // 7. Update execution to move pointer
    await prisma.execution.update({
      where: { id: execution.id },
      data: { current_step_id: nextStepId, status: nextStepId ? 'in_progress' : 'completed' }
    });

    // 8. Recurse or End
    if (!nextStepId) {
      return this.endWorkflow(execution.id, 'completed');
    }

    return this.processStep(execution.id, nextStepId, iteration + 1);
  },

  /**
   * Action submission for manual steps (Spec # Approve Action)
   */
  async submitAction(executionId, actionData, userId) {
    const execution = await prisma.execution.findUnique({
      where: { id: parseInt(executionId) },
      include: { triggered_user: true }
    });

    if (!execution || execution.status !== 'awaiting_approval') {
      throw new Error('This execution is not waiting for a manual action.');
    }

    const user = await prisma.user.findUnique({ where: { id: parseInt(userId) } });
    if (!user) throw new Error('User not found');

    const updatedData = { ...execution.data, ...actionData };
    
    // Log the manual decision
    await prisma.log.create({
       data: {
         execution_id: execution.id,
         step_id: execution.current_step_id,
         status: 'completed',
         approver_id: user.id,
         approver_name: user.name,
         approver_role: user.role,
         decision: actionData.decision || (actionData.status === 'REJECTED' ? 'rejected' : 'approved'),
         decision_reason: actionData.decision_reason || 'Manual override'
       }
    });

    await prisma.execution.update({
      where: { id: execution.id },
      data: { data: updatedData, status: 'in_progress' }
    });

    // RE-EVALUATE Brain
    const step = await prisma.step.findUnique({
      where: { id: execution.current_step_id },
      include: { rules: { include: { next_step: true } } }
    });

    const { next_step_id } = await evaluateAllRules(step.rules, updatedData);

    await prisma.execution.update({
      where: { id: execution.id },
      data: { current_step_id: next_step_id }
    });

    if (!next_step_id) return this.endWorkflow(execution.id, 'completed');
    
    return this.processStep(execution.id, next_step_id, 1);
  },

  async endWorkflow(executionId, status) {
    await prisma.execution.update({
      where: { id: executionId },
      data: { status, current_step_id: null } 
    });
    logger.success(`[Workflow] Exec #${executionId} finished successfully.`);
  },

  async failExecution(executionId, reason) {
    await prisma.execution.update({
      where: { id: executionId },
      data: { status: 'failed' }
    });
    await prisma.log.create({
      data: { execution_id: executionId, status: 'failed', decision_reason: reason }
    });
    logger.error(`[Workflow] Exec #${executionId} FAILED: ${reason}`);
  },

  async getExecution(executionId) {
    return prisma.execution.findUnique({
      where: { id: parseInt(executionId) },
      include: { 
        logs: { orderBy: { timestamp: 'asc' }, include: { step: true } }, 
        step_messages: { orderBy: { created_at: 'asc' } },
        current_step: true,
        triggered_user: true,
        workflow: { 
          include: { 
            steps: { orderBy: { order: 'asc' } }
          }
        }
      }
    });
  },

  async getAllExecutions() {
    return prisma.execution.findMany({
      orderBy: { created_at: 'desc' },
      include: { workflow: { select: { name: true } }, current_step: { select: { name: true } } }
    });
  },

  async cancelExecution(executionId) {
    const execution = await prisma.execution.update({
      where: { id: parseInt(executionId) },
      data: { status: 'cancelled' }
    });
    
    await prisma.log.create({
      data: { execution_id: execution.id, status: 'cancelled' }
    });
    
    logger.info(`[Workflow] Exec #${executionId} CANCELLED.`);
    return execution;
  },

  async retryExecution(executionId) {
    let execution = await prisma.execution.findUnique({ where: { id: parseInt(executionId) }});
    
    if (!execution || ['in_progress', 'completed', 'cancelled'].includes(execution.status)) {
        throw new Error(`Cannot retry execution in ${execution?.status || 'UNKNOWN'} state.`);
    }

    execution = await prisma.execution.update({
      where: { id: parseInt(executionId) },
      data: { status: 'in_progress' }
    });

    await prisma.log.create({
      data: { execution_id: execution.id, status: 'retrying' }
    });
    
    logger.info(`[Workflow] Exec #${executionId} Retrying...`);

    await this.processStep(execution.id, execution.current_step_id, 0);

    return this.getExecution(execution.id);
  },

  async getExecutionLogs(executionId) {
    return prisma.log.findMany({
      where: { execution_id: parseInt(executionId) },
      orderBy: { timestamp: 'asc' },
      include: { step: { select: { name: true, step_type: true } } }
    });
  }
};

module.exports = executionEngine;
