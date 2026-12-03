import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../src/core/EventBus';

interface TestEvents {
  ping: { n: number };
  other: string;
}

describe('EventBus', () => {
  it('entrega o payload aos ouvintes do evento certo', () => {
    const bus = new EventBus<TestEvents>();
    const ping = vi.fn();
    const other = vi.fn();
    bus.on('ping', ping);
    bus.on('other', other);
    bus.emit('ping', { n: 1 });
    expect(ping).toHaveBeenCalledWith({ n: 1 });
    expect(other).not.toHaveBeenCalled();
  });

  it('on() devolve uma função que remove o ouvinte', () => {
    const bus = new EventBus<TestEvents>();
    const fn = vi.fn();
    const off = bus.on('ping', fn);
    off();
    bus.emit('ping', { n: 1 });
    expect(fn).not.toHaveBeenCalled();
  });

  it('once() dispara uma vez só', () => {
    const bus = new EventBus<TestEvents>();
    const fn = vi.fn();
    bus.once('other', fn);
    bus.emit('other', 'a');
    bus.emit('other', 'b');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a');
  });

  it('um ouvinte pode se remover durante o emit sem pular os outros', () => {
    const bus = new EventBus<TestEvents>();
    const second = vi.fn();
    const off = bus.on('ping', () => off());
    bus.on('ping', second);
    bus.emit('ping', { n: 2 });
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('clear() remove todos', () => {
    const bus = new EventBus<TestEvents>();
    const fn = vi.fn();
    bus.on('ping', fn);
    bus.clear();
    bus.emit('ping', { n: 3 });
    expect(fn).not.toHaveBeenCalled();
  });
});
