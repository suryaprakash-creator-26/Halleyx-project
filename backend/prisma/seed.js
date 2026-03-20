// ================================================
// SEED FILE — populate DB with initial test data
// ================================================
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database (Structural Fix Phase)...\n');

  // ── Create Users ──────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: { name: 'Admin User', email: 'admin@company.com', role: 'ADMIN' },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@company.com' },
    update: {},
    create: { name: 'Sarah Manager', email: 'manager@company.com', role: 'MANAGER' },
  });

  const finance = await prisma.user.upsert({
    where: { email: 'finance@company.com' },
    update: {},
    create: { name: 'Mike Finance', email: 'finance@company.com', role: 'FINANCE' },
  });

  const ceo = await prisma.user.upsert({
    where: { email: 'ceo@company.com' },
    update: {},
    create: { name: 'Alice CEO', email: 'ceo@company.com', role: 'CEO' },
  });

  const employee1 = await prisma.user.upsert({
    where: { email: 'john@company.com' },
    update: {},
    create: { name: 'John Doe', email: 'john@company.com', role: 'EMPLOYEE' },
  });

  console.log('✅ Users created or synced');

  // ── Phase 2: Create Workflow ──────────────────
  console.log('🏗️  Creating Spec-Compliant Expense Workflow...');
  const workflow = await prisma.workflow.create({
    data: {
      name: 'Corporate Expense Flow v2',
      version: 1,
      is_active: true,
      input_schema: {
        amount: { type: 'number', required: true },
        description: { type: 'string', required: true },
        country: { type: 'string', required: true },
        priority: { type: 'select', options: ['Low', 'Medium', 'High'], required: true }
      }
    }
  });

  // Step 1: Employee Submission (AUTO)
  const s1 = await prisma.step.create({
    data: {
      workflow_id: workflow.id,
      name: 'Start Submission',
      step_type: 'task',
      order: 1,
      is_manual: false,
      assignee_role: 'EMPLOYEE',
      message_template: 'Hello {{employee_name}}, your request for {{amount}} has been logged.'
    }
  });

  // Step 2: Manager Approval (MANUAL)
  const s2 = await prisma.step.create({
    data: {
      workflow_id: workflow.id,
      name: 'Manager Approval',
      step_type: 'approval',
      order: 2,
      is_manual: true,
      assignee_role: 'MANAGER',
      message_template: 'Manager Review Required: {{employee_name}} submitted {{amount}} for {{description}}.'
    }
  });

  // Step 3: CEO Review (MANUAL - for high amounts)
  const s3 = await prisma.step.create({
    data: {
      workflow_id: workflow.id,
      name: 'CEO Final Review',
      step_type: 'approval',
      order: 3,
      is_manual: true,
      assignee_role: 'CEO',
      message_template: 'CRITICAL: High value request from {{employee_name}} requires CEO sign-off.'
    }
  });

  // Step 4: Finance Processing (AUTO)
  const s4 = await prisma.step.create({
    data: {
      workflow_id: workflow.id,
      name: 'Finance Sync',
      step_type: 'notification',
      order: 4,
      is_manual: false,
      assignee_role: 'FINANCE',
      message_template: 'Finance alert: Payment for {{amount}} is now queued for {{employee_name}}.'
    }
  });

  // Step 5: Rejection Node
  const s5 = await prisma.step.create({
    data: {
      workflow_id: workflow.id,
      name: 'Rejection Node',
      step_type: 'notification',
      order: 5,
      is_manual: false,
      assignee_role: 'EMPLOYEE',
      message_template: 'Sorry {{employee_name}}, your request for {{amount}} was rejected.'
    }
  });

  // Update Start Step
  await prisma.workflow.update({
    where: { id: workflow.id },
    data: { start_step_id: s1.id }
  });

  // ── Phase 3: String-Based Rules (Spec #4) ─────
  
  // S1 (Submission) always goes to S2 (Manager)
  await prisma.rule.create({ data: { step_id: s1.id, next_step_id: s2.id, condition: 'DEFAULT', priority: 1 } });

  // S2 (Manager) -> S3 (CEO) if amount > 5000 AND approved
  await prisma.rule.create({ 
    data: { 
      step_id: s2.id, 
      next_step_id: s3.id, 
      condition: "status == 'approved' && amount > 5000",
      priority: 10 
    } 
  });

  // S2 (Manager) -> S4 (Finance) if amount <= 5000 AND approved
  await prisma.rule.create({ 
    data: { 
      step_id: s2.id, 
      next_step_id: s4.id, 
      condition: "status == 'approved' && amount <= 5000",
      priority: 8 
    } 
  });

  // S2 (Manager) -> S5 (Reject) if rejected
  await prisma.rule.create({ 
    data: { 
      step_id: s2.id, 
      next_step_id: s5.id, 
      condition: "status == 'rejected'",
      priority: 5 
    } 
  });

  // S3 (CEO) -> S4 (Finance) if approved
  await prisma.rule.create({ 
    data: { 
      step_id: s3.id, 
      next_step_id: s4.id, 
      condition: "status == 'approved'",
      priority: 10 
    } 
  });

  // S3 (CEO) -> S5 (Reject) if rejected
  await prisma.rule.create({ 
    data: { 
      step_id: s3.id, 
      next_step_id: s5.id, 
      condition: "status == 'rejected'",
      priority: 5 
    } 
  });

  // Default fallbacks
  await prisma.rule.create({ data: { step_id: s2.id, next_step_id: s5.id, condition: 'DEFAULT', priority: 1 } });
  await prisma.rule.create({ data: { step_id: s3.id, next_step_id: s5.id, condition: 'DEFAULT', priority: 1 } });

  console.log('✅ spec-compliant workflow seeded successfully!');
  console.log('\n🎉 Structural Fix Seeding Complete!');
}

main()
  .catch((e) => {
    console.error('❌ Sync failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

