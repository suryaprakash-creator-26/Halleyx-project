// ================================================
// NOTIFICATION SERVICE — Decision & Forwarding
// ================================================
const logger = require('../utils/logger');

/**
 * Sends a notification to the employee about an approval/rejection decision.
 */
const sendDecisionNotification = async ({ to_user_id, approver_name, approver_id, approver_role, decision, reason, workflow_name, step_name }) => {
  logger.info(`[Notification] Sending ${decision} alert to User #${to_user_id} for ${workflow_name}`);
  
  // In a real app, this would send an email or push notification.
  // For this demo, we'll log it clearly.
  console.log(`
    -------------------------------------------------------
    📧 NOTIFICATION TO EMPLOYEE (User #${to_user_id})
    Subject: Your expense has been ${decision} ${decision === 'approved' ? '✓' : '✕'}
    
    Workflow: ${workflow_name} · Step: ${step_name}
    Status: ${decision.toUpperCase()}
    
    Your request has been ${decision} by ${approver_name}.
    Approved by: ${approver_name} (${approver_id})
    Role: ${approver_role}
    Decision: ${decision}
    Reason: ${reason}
    -------------------------------------------------------
  `);
  
  return true;
};

/**
 * Sends a forward notification to the next role (e.g., Finance).
 */
const sendForwardNotification = async ({ to_email, exec, previousLog, employee_name }) => {
  logger.info(`[Notification] Forwarding execution #${exec.id} to ${to_email}`);

  console.log(`
    -------------------------------------------------------
    📧 NOTIFICATION TO ${to_email}
    Subject: Expense forwarded for Action — ${exec.workflow.name}
    
    Forwarded by:
    Name: ${previousLog.approver_name}
    ID: ${previousLog.approver_id}
    Role: ${previousLog.approver_role}
    Decision: ${previousLog.decision}
    Rule: ${previousLog.decision_reason}

    Submitted by:
    Name: ${employee_name}
    Data: ${JSON.stringify(exec.data)}
    -------------------------------------------------------
  `);

  return true;
};

module.exports = {
  sendDecisionNotification,
  sendForwardNotification
};
