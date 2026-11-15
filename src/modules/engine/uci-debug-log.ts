/**
 * Keeps a development-only record of the UCI traffic of every engine instance.
 *
 * @remarks
 * The record exists to explain an illegal move received from an engine: nothing
 * is printed until one is reported, then the recent traffic of all instances is
 * dumped once, in order, to the console. It is shared so that a dump shows what
 * the analysis engine and the opponent's engine were doing at the same time.
 *
 * @packageDocumentation
 */

/** Query parameter that turns the record on, as in `?debugUci=1`. */
const UCI_DEBUG_QUERY_PARAMETER = 'debugUci';

/**
 * Number of events kept. When the record is full the oldest event is overwritten,
 * so a dump covers the last few minutes of play rather than the whole session.
 */
export const UCI_DEBUG_BUFFER_CAPACITY = 2000;

/** One entry of the record. */
export interface UciDebugEvent {
  /** Instant of the event, in milliseconds since the Unix epoch. */
  timestamp: number;
  /** `sent` to an engine, `received` from one, or noted by the `application`. */
  direction: 'sent' | 'received' | 'application';
  /** Human-readable name of the engine instance concerned. */
  engine: string;
  /** Identifier of the search the event belongs to, when known. */
  searchId?: number | null;
  /** Identifier of the search the application was waiting for at that instant. */
  activeSearchId?: number | null;
  /** Command sent to the engine. */
  command?: string;
  /** Line received during the UCI handshake. */
  handshake?: string;
  /** Line received as the answer to a search. */
  response?: string;
  /** Position of the search the event belongs to. */
  fen?: string | null;
  /** True when the search was asked to stop before it answered. */
  stoppedSearch?: boolean;
  /** True when the answer belongs to a search the application no longer waits for. */
  possiblyStale?: boolean;
  /** Move the application rejected. */
  move?: string;
}

/** Bounded record of UCI events, printed on demand. */
export class UciDebugLog {
  private buffer: UciDebugEvent[] = [];
  private next = 0;
  private count = 0;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Tells whether events are being recorded.
   *
   * @returns `true` only in a development build opened with `?debugUci=1`.
   */
  public isEnabled(): boolean {
    return import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get(UCI_DEBUG_QUERY_PARAMETER) === '1';
  }

  /**
   * Adds an event to the record. Does nothing when the record is off.
   *
   * @param event Event to keep; its timestamp is set here.
   */
  public record(event: Omit<UciDebugEvent, 'timestamp'>): void {
    if (!this.isEnabled()) return;

    this.buffer[this.next] = { ...event, timestamp: Date.now() };
    this.next = (this.next + 1) % UCI_DEBUG_BUFFER_CAPACITY;
    this.count = Math.min(this.count + 1, UCI_DEBUG_BUFFER_CAPACITY);
  }

  /**
   * Prints the record to the console on the next task and empties it.
   *
   * @remarks
   * Deferred so that events recorded in the same task as the call, such as the
   * note about the rejected move, are part of the dump. Calls made before the
   * dump happens are merged into it.
   */
  public flushSoon(): void {
    if (!this.isEnabled() || this.flushTimer !== null) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flush();
    }, 0);
  }

  private flush(): void {
    const first = (this.next - this.count + UCI_DEBUG_BUFFER_CAPACITY) % UCI_DEBUG_BUFFER_CAPACITY;
    const events: UciDebugEvent[] = [];
    for (let i = 0; i < this.count; i++) {
      const event = this.buffer[(first + i) % UCI_DEBUG_BUFFER_CAPACITY];
      if (event) events.push(event);
    }

    this.buffer = [];
    this.next = 0;
    this.count = 0;

    if (events.length === 0) return;

    const formattedEvents = events.map(({ timestamp, ...event }) => ({
      time: new Date(timestamp).toISOString(),
      ...event,
    }));
    console.info(
      '[Xiangqi Forge UCI debug dump]',
      JSON.stringify({ events: formattedEvents })
    );
  }
}

/** Record shared by every engine instance of the application. */
export const uciDebugLog = new UciDebugLog();
