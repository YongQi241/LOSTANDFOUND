// Share work only while it is running. Never keep a settled result or error.
export class InFlight {
  #pending = new Map();

  run(key, start) {
    const current = this.#pending.get(key);
    if (current) return current;
    if (this.#pending.size >= 256) return start();
    const work = start().finally(() => {
      // A write may have cleared the old entry while a newer read was starting.
      if (this.#pending.get(key) === work) this.#pending.delete(key);
    });
    this.#pending.set(key, work);
    return work;
  }

  clear() { this.#pending.clear(); }
}
