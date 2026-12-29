import { DOWN, LEFT, RIGHT, UP, type Dir } from './direction';

export type Command = Dir | 'hop' | 'wait';

const FROM_SYMBOL: Record<string, Command> = {
  R: RIGHT, D: DOWN, L: LEFT, U: UP, '*': 'hop', '.': 'wait',
};
const DIR_SYMBOLS = 'RDLU';

export const parseCommands = (text: string): Command[] =>
  [...text].map((symbol) => {
    const command = FROM_SYMBOL[symbol];
    if (command === undefined) throw new Error(`Unknown command "${symbol}"`);
    return command;
  });

export const commandSymbol = (c: Command): string =>
  c === 'hop' ? '*' : c === 'wait' ? '.' : DIR_SYMBOLS[c]!;

export const isStep = (c: Command): boolean => c !== 'wait';
