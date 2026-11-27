import * as migration_20260806_111936_quotes from './20260806_111936_quotes';
import * as migration_20261127_173718_til from './20261127_173718_til';

export const migrations = [
  {
    up: migration_20260806_111936_quotes.up,
    down: migration_20260806_111936_quotes.down,
    name: '20260806_111936_quotes',
  },
  {
    up: migration_20261127_173718_til.up,
    down: migration_20261127_173718_til.down,
    name: '20261127_173718_til'
  },
];
