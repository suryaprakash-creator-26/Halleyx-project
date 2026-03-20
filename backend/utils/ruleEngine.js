// ================================================
// RULE ENGINE — Logic Evaluator (Phase 5)
// ================================================

/**
 * Evaluates a string condition against a data payload
 * Supports: ==, !=, >, <, >=, <=, &&, ||, contains(), startsWith()
 */
function evaluateCondition(condition, data) {
  // Handle DEFAULT — always true
  if (!condition || condition.trim().toUpperCase() === 'DEFAULT') return true;

  let expr = condition;

  // Step 1: Replace string functions
  expr = expr.replace(/contains\((\w+),\s*['"](.+?)['"]\)/g, (m, field, val) => {
    const v = data[field];
    return v != null ? String(v).toLowerCase().includes(val.toLowerCase()) : false;
  });
  expr = expr.replace(/startsWith\((\w+),\s*['"](.+?)['"]\)/g, (m, field, val) => {
    const v = data[field];
    return v != null ? String(v).toLowerCase().startsWith(val.toLowerCase()) : false;
  });
  expr = expr.replace(/endsWith\((\w+),\s*['"](.+?)['"]\)/g, (m, field, val) => {
    const v = data[field];
    return v != null ? String(v).toLowerCase().endsWith(val.toLowerCase()) : false;
  });

  // Step 2: Substitute field names with actual values
  // We sort by length descending to avoid partial matches (e.g., 'amount' vs 'amount_total')
  Object.keys(data).sort((a,b) => b.length - a.length).forEach(key => {
    const val = data[key];
    const regex = new RegExp(`\\b${key}\\b`, 'g');
    const replacement = typeof val === 'string' ? `"${val}"` : String(val ?? null);
    expr = expr.replace(regex, replacement);
  });

  // Step 3: Safe evaluate
  try {
    // Note: In production, use an expression parser instead of Function() for security.
    return !!Function('"use strict"; return (' + expr + ')')();
  } catch (err) {
    console.error(`Rule Evaluation Error [${condition}] -> [${expr}]:`, err.message);
    return false;
  }
}

/**
 * Evaluates all rules for a step and returns the first match
 */
async function evaluateAllRules(rules, inputData) {
  const evaluated = [];

  for (const rule of rules) {
    const result = evaluateCondition(rule.condition, inputData);
    evaluated.push({ 
      rule: rule.condition, 
      result, 
      next_step_id: rule.next_step_id,
      priority: rule.priority 
    });

    if (result === true) {
      return {
        next_step_id: rule.next_step_id,
        matched_rule: rule.condition,
        evaluated
      };
    }
  }

  // If no rule matches, we look for a DEFAULT rule if it wasn't already in the loop
  const defaultRule = rules.find(r => r.condition?.trim().toUpperCase() === 'DEFAULT');
  if (defaultRule) {
    return {
      next_step_id: defaultRule.next_step_id,
      matched_rule: 'DEFAULT',
      evaluated: [...evaluated, { rule: 'DEFAULT', result: true, next_step_id: defaultRule.next_step_id }]
    };
  }

  throw new Error(`Execution stall: No matching rule for step. (Checked ${rules.length} branches)`);
}

module.exports = { evaluateCondition, evaluateAllRules };

