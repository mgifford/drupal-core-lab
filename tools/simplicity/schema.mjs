// Minimal JSON Schema (2020-12 subset) validator for the simplicity profile. No dependency, no network.
//
// Supported: type (string or array), required, properties, additionalProperties (boolean/schema), items,
// minItems/maxItems, minLength/maxLength, pattern, enum, const, minimum/maximum, $ref (local), oneOf/anyOf/allOf.
// Not supported: format, dependencies, propertyNames, unevaluatedProperties, remote refs. The schema uses only the
// supported subset, and `schemaProblems()` reports any keyword it does not understand so a schema edit cannot
// silently weaken validation.
//
//   import { loadSchema, validate } from './schema.mjs';
//   const errors = validate(profile, loadSchema());

import fs from 'node:fs';

const KNOWN = new Set(['$schema', '$id', '$defs', '$ref', 'title', 'description', 'type', 'required', 'properties',
  'additionalProperties', 'items', 'minItems', 'maxItems', 'minLength', 'maxLength', 'pattern', 'enum', 'const', 'format',
  'minimum', 'maximum', 'oneOf', 'anyOf', 'allOf', 'examples', 'default']);

export function loadSchema(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Keywords in the schema that this validator does not implement. Empty is the expected result. */
export function schemaProblems(schema, path = '#') {
  const problems = [];
  if (!schema || typeof schema !== 'object') return [`${path}: not an object`];
  for (const key of Object.keys(schema)) if (!KNOWN.has(key)) problems.push(`${path}: unsupported keyword ${key}`);
  if (schema.$defs) for (const [name, sub] of Object.entries(schema.$defs)) problems.push(...schemaProblems(sub, `${path}/$defs/${name}`));
  if (schema.properties) for (const [name, sub] of Object.entries(schema.properties)) problems.push(...schemaProblems(sub, `${path}/properties/${name}`));
  if (schema.items) problems.push(...schemaProblems(schema.items, `${path}/items`));
  if (schema.additionalProperties && typeof schema.additionalProperties === 'object') problems.push(...schemaProblems(schema.additionalProperties, `${path}/additionalProperties`));
  for (const k of ['oneOf', 'anyOf', 'allOf']) if (Array.isArray(schema[k])) schema[k].forEach((sub, i) => problems.push(...schemaProblems(sub, `${path}/${k}/${i}`)));
  return problems;
}

const typeOf = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (Number.isInteger(v)) return 'integer';
  return typeof v;
};

function resolveRef(ref, root) {
  if (!ref.startsWith('#/')) throw new Error(`unsupported $ref ${ref}`);
  return ref.slice(2).split('/').reduce((o, part) => (o == null ? o : o[part.replace(/~1/g, '/').replace(/~0/g, '~')]), root);
}

function matchesType(value, type) {
  const actual = typeOf(value);
  if (type === 'number') return actual === 'number' || actual === 'integer';
  return actual === type;
}

/** Validate `value` against `schema`; returns [{path, message}]. */
export function validate(value, schema, root = schema, path = '') {
  const errors = [];
  const fail = (message) => errors.push({ path: path || '/', message });
  if (!schema || typeof schema !== 'object') { fail('schema is not an object'); return errors; }
  if (schema.$ref) return validate(value, resolveRef(schema.$ref, root), root, path);

  if (schema.const !== undefined && JSON.stringify(value) !== JSON.stringify(schema.const)) fail(`must equal ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.some((x) => JSON.stringify(x) === JSON.stringify(value))) fail(`must be one of ${schema.enum.map((x) => JSON.stringify(x)).join(', ')}`);
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => matchesType(value, t))) fail(`expected ${types.join(' or ')}, got ${typeOf(value)}`);
  }
  if (value === undefined || value === null) return errors;

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) fail(`must be >= ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) fail(`must be <= ${schema.maximum}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) fail(`must be at least ${schema.minLength} characters`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) fail(`must be at most ${schema.maxLength} characters`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) fail(`must match ${schema.pattern}`);
    if (schema.format === 'date-time' && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) fail('must be an RFC 3339 date-time');
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) fail(`must have at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) fail(`must have at most ${schema.maxItems} items`);
    if (schema.items) value.forEach((item, i) => errors.push(...validate(item, schema.items, root, `${path}/${i}`)));
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required || []) if (!Object.hasOwn(value, key)) fail(`missing required property ${key}`);
    for (const [key, sub] of Object.entries(schema.properties || {})) {
      if (Object.hasOwn(value, key)) errors.push(...validate(value[key], sub, root, `${path}/${key}`));
    }
    for (const key of Object.keys(value)) {
      if (Object.hasOwn(schema.properties || {}, key) || key === 'required') continue;
      if (schema.additionalProperties === false) fail(`unexpected property ${key}`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') errors.push(...validate(value[key], schema.additionalProperties, root, `${path}/${key}`));
    }
  }
  if (Array.isArray(schema.oneOf)) {
    const ok = schema.oneOf.filter((sub) => validate(value, sub, root, path).length === 0).length;
    if (ok !== 1) fail(`must match exactly one of ${schema.oneOf.length} alternatives (matched ${ok})`);
  }
  if (Array.isArray(schema.anyOf)) {
    if (!schema.anyOf.some((sub) => validate(value, sub, root, path).length === 0)) fail('must match at least one alternative');
  }
  if (Array.isArray(schema.allOf)) for (const sub of schema.allOf) errors.push(...validate(value, sub, root, path));
  return errors;
}

/** Consistency checks the schema cannot express. */
export function profileProblems(profile, { schemaVersion = null } = {}) {
  const problems = [];
  if (!profile || typeof profile !== 'object') return ['profile is not an object'];
  if (schemaVersion && profile.schema_version !== schemaVersion) problems.push(`schema_version ${profile.schema_version} does not match ${schemaVersion}`);
  if (Object.hasOwn(profile, 'score')) problems.push('a combined score must not be present');
  if (profile.gates?.summary?.not_a_verdict !== true) problems.push('gates.summary.not_a_verdict must be true');
  if (Number.isInteger(profile.gates?.summary?.total) && profile.gates.summary.total !== (profile.gates.items || []).length) problems.push('gates.summary.total does not match the number of gates');
  for (const g of profile.gates?.items || []) {
    if (g.not_a_verdict !== true) problems.push(`gate ${g.id}: not_a_verdict must be true`);
    if (!['info', 'warning'].includes(g.severity)) problems.push(`gate ${g.id}: severity must be info or warning`);
  }
  const ids = new Set();
  for (const r of profile.requirements || []) {
    if (ids.has(r.id)) problems.push(`duplicate requirement id ${r.id}`);
    ids.add(r.id);
    if (r.mapped && (!r.purpose || r.necessary === null)) problems.push(`${r.id}: mapped without purpose and necessary`);
    if (r.necessary !== null && typeof r.necessary !== 'boolean') problems.push(`${r.id}: necessary must be boolean or null`);
  }
  for (const p of profile.subject?.patches || []) if (!/^[a-f0-9]{64}$/.test(p.sha256 || '')) problems.push(`patch ${p.path}: sha256 is not 64 hex characters`);
  if (profile.review?.verdict && !['justified', 'simpler-viable', 'insufficient-evidence'].includes(profile.review.verdict)) problems.push(`review verdict ${profile.review.verdict} is not one of the documented values`);
  if (profile.review?.status === 'done' && !profile.review?.verdict) problems.push('review.status is done but no verdict is recorded');
  return problems;
}
