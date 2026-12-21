// @ts-check
/**
 * @typedef {Record<string, unknown>} UnknownRecord
 * @typedef {UnknownRecord & { attributes: UnknownRecord }} LogRecord
 * @typedef {{ start: number, end: number, invalid: boolean }} JsonCandidate
 * @typedef {{ character: string, candidate: number }} JsonDelimiter
 * @typedef {{
 *   readFileSync(path: string, encoding: 'utf8'): string,
 *   rmSync(path: string, options: { force: boolean }): void
 * }} DiagnosticsFs
 * @typedef {(file: string, args: string[], options: { encoding: 'utf8', timeout: number }) => string} ExecFileSync
 * @typedef {{ notice(message: string): void, setOutput(name: string, value: string): void }} DiagnosticsCore
 */

/**
 * Runs diagnostics with explicit dependencies so the deployed logic is directly testable.
 * @param {{
 *   fs: DiagnosticsFs,
 *   execFileSync: ExecFileSync,
 *   env: Record<string, string | undefined>,
 *   core: DiagnosticsCore,
 *   json: Pick<JSON, 'parse' | 'stringify'>
 * }} dependencies
 */
export async function runDiagnostics({ fs, execFileSync, env, core, json }) {
  /** @param {unknown} value @returns {value is UnknownRecord} */
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  /** @param {string} path */
  const readText = (path) => {
    try {
      return fs.readFileSync(path, 'utf8');
    } catch (error) {
      if (isObject(error) && error.code === 'ENOENT') return '';
      throw error;
    }
  };
  /** @param {string} text */
  const parseJsonStream = (text) => {
    if (text.startsWith('\uFEFF')) text = text.slice(1);
    /** @param {string} character */
    const isJsonWhitespace = (character) =>
      character === ' ' || character === '\t' || character === '\n' || character === '\r';
    /** @type {JsonCandidate[]} */
    const candidates = [];
    /** @type {JsonDelimiter[]} */
    const delimiters = [];
    /** @type {number[]} */
    const activeRoots = [];
    let inString = false;
    let escaped = false;
    let truncated = false;
    let rootBoundary = false;
    let linePrefixWhitespace = true;
    /** @param {number} end */
    const closeActiveCandidates = (end) => {
      for (const active of activeRoots) {
        candidates[active].invalid = true;
        candidates[active].end = end;
      }
      delimiters.length = 0;
      activeRoots.length = 0;
      rootBoundary = false;
    };

    // Index roots at line starts (including indentation) or after a
    // complete root and its whitespace. Nested braces may also start
    // candidates; their parent slice deduplicates them later.
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      const startsRoot =
        (character === '{' || character === '[') &&
        (index === 0 || text[index - 1] === '\n' || rootBoundary || linePrefixWhitespace);
      if (rootBoundary && !isJsonWhitespace(character)) rootBoundary = false;
      if (character === '\n') linePrefixWhitespace = true;
      else if (character !== ' ' && character !== '\t' && character !== '\r') {
        linePrefixWhitespace = false;
      }
      if (startsRoot && inString) {
        // Literal newlines are invalid in json strings: recover at the
        // next apparent root instead of losing the rest of the file.
        truncated = true;
        closeActiveCandidates(index);
        inString = false;
        escaped = false;
      }
      if (activeRoots.length === 0 && !startsRoot && !isJsonWhitespace(character)) {
        // Never treat non-json noise or a prefixed record as complete
        // telemetry, even when other valid records can be recovered.
        truncated = true;
      }
      if (inString) {
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === '"') inString = false;
        continue;
      }
      if (character === '"') {
        inString = true;
      } else if (character === '{' || character === '[') {
        let candidate = -1;
        if (startsRoot) {
          candidate = candidates.length;
          candidates.push({ start: index, end: -1, invalid: false });
          activeRoots.push(candidate);
        }
        delimiters.push({ character, candidate });
      } else if (character === '}' || character === ']') {
        if (delimiters.length === 0) continue;
        const expected = character === '}' ? '{' : '[';
        const current = delimiters.at(-1);
        if (!current) continue;
        if (current.character !== expected) {
          truncated = true;
          closeActiveCandidates(index + 1);
          continue;
        }
        const opened = delimiters.pop();
        if (!opened) continue;
        if (opened.candidate >= 0) {
          const openedCandidate = candidates[opened.candidate];
          if (openedCandidate) openedCandidate.end = index + 1;
          activeRoots.pop();
          if (activeRoots.length === 0 && delimiters.length === 0) {
            rootBoundary = true;
          }
        }
      }
    }

    /** @type {unknown[]} */
    const records = [];
    let invalidRecords = 0;
    let skipUntil = -1;
    for (const candidate of candidates) {
      if (candidate.start < skipUntil) continue;
      if (candidate.end < 0) {
        // An unclosed outer record makes every nested/later candidate
        // ambiguous; never salvage a fragment as a complete record.
        truncated = true;
        break;
      }
      if (!candidate.invalid) {
        try {
          records.push(json.parse(text.slice(candidate.start, candidate.end)));
          skipUntil = candidate.end;
          continue;
        } catch {
          // Count one malformed outer record below.
        }
      }
      invalidRecords += 1;
      // Nested column-zero candidates belong to this outer slice. Skip
      // them after success or failure to avoid quadratic reparsing;
      // disjoint records after this fragment remain recoverable.
      skipUntil = candidate.end;
    }
    return { records, invalidRecords, truncated };
  };
  /**
   * @template T
   * @param {T[]} values
   * @returns {T[]}
   */
  const unique = (values) =>
    [...new Set(values.filter((value) => value !== undefined && value !== null))].slice(0, 20);
  /**
   * @template T
   * @param {T[]} values
   * @returns {T[]}
   */
  const uniqueObjects = (values) => {
    /** @type {Set<string | undefined>} */
    const seen = new Set();
    /** @type {T[]} */
    const result = [];
    for (const value of values) {
      const key = json.stringify(value);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(value);
      if (result.length === 20) break;
    }
    return result;
  };
  /** @param {unknown} value */
  const diagnosticString = (value) => (typeof value === 'string' ? value.slice(0, 200) : undefined);
  /** @param {unknown} value */
  const diagnosticNumber = (value) =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  /** @param {unknown} value */
  const diagnosticBoolean = (value) => (typeof value === 'boolean' ? value : undefined);
  /** @param {unknown} value */
  const stringArray = (value) => {
    if (!Array.isArray(value)) return undefined;
    const items = /** @type {unknown[]} */ (value);
    return items
      .map((item) => diagnosticString(item))
      .filter((item) => item !== undefined)
      .slice(0, 20);
  };

  let cliVersion = '';
  let cliVersionError = false;
  try {
    cliVersion = (
      execFileSync('gemini', ['--version'], {
        encoding: 'utf8',
        timeout: 5000,
      })
        .trim()
        .split('\n')
        .at(-1) || ''
    ).slice(0, 200);
  } catch {
    cliVersionError = true;
  }

  /** @type {UnknownRecord} */
  let settings = {};
  let settingsError = false;
  try {
    // The action generates this file from the inline settings input on
    // every run. It is the effective settings snapshot, not a second
    // tracked configuration source that could drift independently.
    const settingsText = readText('.gemini/settings.json');
    if (settingsText) {
      const parsedSettings = json.parse(settingsText);
      if (!isObject(parsedSettings)) throw new Error('Invalid settings');
      settings = parsedSettings;
    }
  } catch {
    settingsError = true;
  }

  const telemetryPath = env.TELEMETRY_PATH || '';
  let telemetryText = '';
  let telemetryReadError = false;
  let telemetryCleanupError = false;
  if (telemetryPath) {
    try {
      telemetryText = readText(telemetryPath);
    } catch {
      telemetryReadError = true;
    } finally {
      try {
        fs.rmSync(telemetryPath, { force: true });
      } catch {
        telemetryCleanupError = true;
      }
    }
  }

  const parsedTelemetry = parseJsonStream(telemetryText);
  /** @param {unknown} value @param {string} key */
  const hasOwn = (value, key) =>
    isObject(value) && Object.prototype.hasOwnProperty.call(value, key);
  /** @param {unknown} value */
  const isHrTime = (value) =>
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((part) => typeof part === 'number' && Number.isFinite(part));
  // FileSpanExporter writes SpanImpl's own fields, including
  // _spanContext/_ended. Logs can also have _spanContext, so use the
  // complete span shape rather than that field alone.
  /** @param {unknown} record */
  const looksLikeSpan = (record) =>
    [
      'startTime',
      'endTime',
      'parentSpanContext',
      '_ended',
      'ended',
      '_duration',
      'duration',
      'status',
      'kind',
      'links',
      'events',
    ].some((key) => hasOwn(record, key));
  /** @param {unknown} record @returns {record is UnknownRecord} */
  const isSpanRecord = (record) => {
    const spanContext = isObject(record) ? record._spanContext || record.spanContext : null;
    return (
      isObject(record) &&
      isObject(record.attributes) &&
      typeof record.name === 'string' &&
      typeof record.kind === 'number' &&
      isObject(spanContext) &&
      typeof spanContext.traceId === 'string' &&
      typeof spanContext.spanId === 'string' &&
      isHrTime(record.startTime) &&
      isHrTime(record.endTime) &&
      isObject(record.status) &&
      (typeof record._ended === 'boolean' || typeof record.ended === 'boolean')
    );
  };
  // FileMetricExporter writes { resource, scopeMetrics }, unlike the
  // log and span objects which have a root attributes field.
  /** @param {unknown} record @returns {record is UnknownRecord} */
  const isMetricRecord = (record) =>
    isObject(record) &&
    isObject(record.resource) &&
    Array.isArray(record.scopeMetrics) &&
    record.scopeMetrics.every(
      (scope) =>
        isObject(scope) &&
        isObject(scope.scope) &&
        typeof scope.scope.name === 'string' &&
        Array.isArray(scope.metrics) &&
        scope.metrics.every(
          (metric) =>
            isObject(metric) &&
            isObject(metric.descriptor) &&
            typeof metric.descriptor.name === 'string' &&
            typeof metric.dataPointType === 'number' &&
            Array.isArray(metric.dataPoints),
        ),
    );
  /** @param {unknown} record @returns {record is LogRecord} */
  const isLogRecord = (record) =>
    isObject(record) &&
    isObject(record.attributes) &&
    !looksLikeSpan(record) &&
    !hasOwn(record, 'scopeMetrics');
  const logRecords = parsedTelemetry.records.filter(isLogRecord);
  const spanRecords = parsedTelemetry.records.filter(isSpanRecord);
  const metricRecords = parsedTelemetry.records.filter(isMetricRecord);
  const recognizedRecordCount = new Set([...logRecords, ...spanRecords, ...metricRecords]).size;
  const attributes = logRecords.map((record) => record.attributes);
  const cliEventCount = attributes.filter(
    (item) =>
      typeof item['event.name'] === 'string' && item['event.name'].startsWith('gemini_cli.'),
  ).length;
  const unrecognizedRecords = parsedTelemetry.records.length - recognizedRecordCount;
  const config = attributes.find((item) => item['event.name'] === 'gemini_cli.config');
  const generationEvents = attributes.filter(
    (item) => typeof item['gen_ai.request.model'] === 'string',
  );
  const apiEvents = attributes.filter(
    (item) =>
      item['event.name'] === 'gemini_cli.api_request' ||
      item['event.name'] === 'gemini_cli.api_response',
  );
  const parameterNames = {
    'gen_ai.request.temperature': 'temperature',
    'gen_ai.request.top_p': 'topP',
    'gen_ai.request.top_k': 'topK',
    'gen_ai.request.choice.count': 'candidateCount',
    'gen_ai.request.seed': 'seed',
    'gen_ai.request.frequency_penalty': 'frequencyPenalty',
    'gen_ai.request.presence_penalty': 'presencePenalty',
    'gen_ai.request.max_tokens': 'maxTokens',
    'gen_ai.output.type': 'outputType',
  };
  const generationParameters = uniqueObjects(
    generationEvents.map((item) => {
      /** @type {Record<string, string | number | undefined>} */
      const parameters = {
        model: diagnosticString(item['gen_ai.request.model']),
      };
      for (const [sourceName, targetName] of Object.entries(parameterNames)) {
        const value =
          targetName === 'outputType'
            ? diagnosticString(item[sourceName])
            : diagnosticNumber(item[sourceName]);
        if (value !== undefined) parameters[targetName] = value;
      }
      return parameters;
    }),
  );
  const routingEvents = attributes.filter(
    (item) => item['event.name'] === 'gemini_cli.model_routing',
  );
  const routingDecisions = uniqueObjects(
    routingEvents.map((item) => ({
      model: diagnosticString(item.decision_model),
      source: diagnosticString(item.decision_source),
      failed: diagnosticBoolean(item.failed),
    })),
  );
  const toolCalls = attributes.filter((item) => item['event.name'] === 'gemini_cli.tool_call');
  const writeFileCalls = toolCalls.filter((item) => item.function_name === 'write_file');
  const writeFileSucceededCount = writeFileCalls.filter((item) => item.success === true).length;
  const writeFileTelemetryComplete =
    cliEventCount > 0 &&
    unrecognizedRecords === 0 &&
    !telemetryReadError &&
    !parsedTelemetry.truncated &&
    parsedTelemetry.invalidRecords === 0;
  const projectTools = isObject(settings.tools) ? settings.tools : null;
  const modelConfigs = isObject(settings.modelConfigs) ? settings.modelConfigs : null;
  const modelOverrides =
    modelConfigs && Array.isArray(modelConfigs.customOverrides)
      ? modelConfigs.customOverrides
          .slice(0, 20)
          .filter(isObject)
          .map((override) => {
            const match = isObject(override.match) ? override.match : null;
            const modelConfig = isObject(override.modelConfig) ? override.modelConfig : null;
            const genConfig =
              modelConfig && isObject(modelConfig.generateContentConfig)
                ? modelConfig.generateContentConfig
                : null;
            const thinkingConfig =
              genConfig && isObject(genConfig.thinkingConfig) ? genConfig.thinkingConfig : null;
            /** @type {Record<string, string>} */
            const entry = {};
            const model = diagnosticString(match?.model);
            const thinkingLevel = diagnosticString(thinkingConfig?.thinkingLevel);
            if (model !== undefined) entry.model = model;
            if (thinkingLevel !== undefined) entry.thinkingLevel = thinkingLevel;
            return entry;
          })
          .filter((entry) => Object.keys(entry).length > 0)
      : undefined;
  /** @type {Record<string, unknown>} */
  const projectSettings = {
    policyPaths: stringArray(settings.policyPaths),
    contextFileNames: isObject(settings.context)
      ? stringArray(settings.context.fileName)
      : undefined,
    customIgnoreFilePaths:
      isObject(settings.context) && isObject(settings.context.fileFiltering)
        ? stringArray(settings.context.fileFiltering.customIgnoreFilePaths)
        : undefined,
    tools: projectTools
      ? Object.fromEntries(
          ['core', 'include', 'exclude']
            .map((key) => [key, stringArray(projectTools[key])])
            .filter(([, value]) => value !== undefined),
        )
      : undefined,
  };
  if (modelOverrides !== undefined) {
    projectSettings.modelOverrides = modelOverrides;
  }
  const requestedModel = env.GEMINI_MODEL ? diagnosticString(env.GEMINI_MODEL) : undefined;
  const requestedEffort = env.GEMINI_EFFORT ? diagnosticString(env.GEMINI_EFFORT) : undefined;
  /** @type {Record<string, unknown>} */
  const diagnostics = {
    outcome: env.GEMINI_OUTCOME || '',
    cliVersion,
    cliVersionError,
    configuration: config
      ? {
          model: diagnosticString(config.model),
          approvalMode: diagnosticString(config.approval_mode),
          outputFormat: diagnosticString(config.output_format),
          coreTools:
            typeof config.core_tools_enabled === 'string'
              ? unique(config.core_tools_enabled.split(',').map(diagnosticString).filter(Boolean))
              : [],
          debugMode: diagnosticBoolean(config.debug_mode),
          sandboxEnabled: diagnosticBoolean(config.sandbox_enabled),
          authType: diagnosticString(config.auth_type),
          logUserPromptsEnabled: diagnosticBoolean(config.log_user_prompts_enabled),
        }
      : null,
    observedModels: unique([
      ...generationEvents.map((item) => diagnosticString(item['gen_ai.request.model'])),
      ...apiEvents.map((item) => diagnosticString(item.model)),
    ]),
    generationEventCount: generationEvents.length,
    generationParameters,
    routingEventCount: routingEvents.length,
    routingDecisions,
    toolCalls: {
      count: toolCalls.length,
      names: unique(toolCalls.map((item) => diagnosticString(item.function_name))),
      failedCount: toolCalls.filter((item) => item.success === false).length,
      writeFileCalls: {
        count: writeFileCalls.length,
        succeededCount: writeFileSucceededCount,
        failedCount: writeFileCalls.filter((item) => item.success === false).length,
      },
    },
    projectSettings,
    settingsError,
    telemetry: {
      pathConfigured: Boolean(telemetryPath),
      available: telemetryText.length > 0,
      readError: telemetryReadError,
      cleanupError: telemetryCleanupError,
      records: parsedTelemetry.records.length,
      recognizedRecords: recognizedRecordCount,
      logRecords: logRecords.length,
      spanRecords: spanRecords.length,
      metricRecords: metricRecords.length,
      cliEventCount,
      unrecognizedRecords,
      invalidRecords: parsedTelemetry.invalidRecords,
      truncated: parsedTelemetry.truncated,
    },
  };
  if (requestedModel !== undefined) {
    diagnostics.requestedModel = requestedModel;
  }
  if (requestedEffort !== undefined) {
    diagnostics.requestedEffort = requestedEffort;
  }
  core.setOutput('write-file-succeeded-count', String(writeFileSucceededCount));
  core.setOutput('write-file-telemetry-complete', String(writeFileTelemetryComplete));
  core.notice(`Gemini execution diagnostics: ${json.stringify(diagnostics)}`);
}
