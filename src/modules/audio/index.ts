/**
 * Exposes sound settings, procedural synthesis, and the shared audio hook/service.
 *
 * @remarks
 * Consumers use this barrel rather than depending on Web Audio implementation
 * details held by the service.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './sound-synthesizer';
export * from './audio-service';
export * from './useXiangqiAudio';
export * from './useSoundShortcut';
