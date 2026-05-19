#!/usr/bin/env node
/**
 * model-router.js — IVANKO OS Model Router
 * 
 * Routes tasks to the right AI model based on:
 * - Task type (fast_cheap, critical_reasoning, large_planning, local_private)
 * - Agent defaults (per-agent routing)
 * - Manual override (explicit model selection)
 * - Fallback chain (primary → fallback → next available)
 * 
 * Usage:
 *   const router = require('./model-router');
 *   router.resolve('quote_generation');  // → 'anthropic/claude-sonnet-4-6'
 *   router.resolve('lead_normalization', { agent: 'intake' });  // → 'deepseek/deepseek-v4-flash'
 */

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.resolve(__dirname, 'models.json');

let config = null;

function loadConfig() {
  if (!config) {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  }
  return config;
}

/**
 * Resolve the best model for a task.
 * @param {string} taskType — 'quote_generation', 'lead_normalization', etc.
 * @param {object} opts — { agent, model_override }
 * @returns {object} { model_id, route, display_name, fallback }
 */
function resolve(taskType, opts = {}) {
  const cfg = loadConfig();
  
  // 1. Explicit model override — always respected
  if (opts.model_override) {
    const model = cfg.models[opts.model_override];
    if (model) {
      return {
        model_id: opts.model_override,
        route: 'manual_override',
        display_name: model.display,
        provider: model.provider,
        cost: model.cost,
        requires_auth: model.requires_auth,
        fallback: null
      };
    }
  }

  // 2. Agent-specific default
  if (opts.agent && cfg.agent_defaults[opts.agent]) {
    const agentRoute = cfg.agent_defaults[opts.agent];
    const result = resolveByRoute(agentRoute, cfg);
    if (result) return { ...result, source: 'agent_default' };
  }

  // 3. Task-specific route. Accept either a task name (quote_generation) or a route name (large_planning).
  const route = cfg.task_routes[taskType] || (cfg.routing[taskType] ? taskType : null);
  if (route) {
    const result = resolveByRoute(route, cfg);
    if (result) return { ...result, source: cfg.task_routes[taskType] ? 'task_route' : 'route_direct' };
  }

  // 4. Default: fast_cheap
  const result = resolveByRoute('fast_cheap', cfg);
  if (result) return { ...result, source: 'default' };

  // 5. Absolute fallback — first active model
  for (const [id, model] of Object.entries(cfg.models)) {
    if (model.status === 'active') {
      return { model_id: id, route: 'fallback', display_name: model.display,
        provider: model.provider, cost: model.cost, source: 'emergency' };
    }
  }

  return { model_id: null, route: null, display_name: 'No Model Available', error: 'No active models' };
}

function resolveByRoute(route, cfg) {
  const routing = cfg.routing[route];
  if (!routing) return null;

  // Primary
  if (routing.primary && cfg.models[routing.primary]?.status === 'active') {
    const m = cfg.models[routing.primary];
    return {
      model_id: routing.primary,
      route,
      display_name: m.display,
      provider: m.provider,
      cost: m.cost,
      requires_auth: m.requires_auth,
      fallback: routing.fallback || null
    };
  }

  // Fallback
  if (routing.fallback && cfg.models[routing.fallback]?.status === 'active') {
    const m = cfg.models[routing.fallback];
    return {
      model_id: routing.fallback,
      route,
      display_name: m.display,
      provider: m.provider,
      cost: m.cost,
      requires_auth: m.requires_auth,
      fallback: null
    };
  }

  return null;
}

/**
 * List all routes with their current resolution.
 */
function listRoutes() {
  const cfg = loadConfig();
  const result = {};
  for (const [route, routing] of Object.entries(cfg.routing)) {
    const resolved = resolveByRoute(route, cfg);
    result[route] = {
      description: routing.description,
      primary: routing.primary,
      fallback: routing.fallback,
      resolved: resolved?.model_id || null,
      resolved_name: resolved?.display_name || null,
    };
  }
  return result;
}

/**
 * List agent model assignments.
 */
function listAgentAssignments() {
  const cfg = loadConfig();
  const result = {};
  for (const [agent, route] of Object.entries(cfg.agent_defaults)) {
    const resolved = resolveByRoute(route, cfg);
    result[agent] = {
      route,
      model: resolved?.model_id || null,
      display: resolved?.display_name || null,
    };
  }
  return result;
}

module.exports = { resolve, listRoutes, listAgentAssignments, loadConfig };
