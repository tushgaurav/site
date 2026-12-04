import * as migration_20260806_111936_quotes from './20260806_111936_quotes';
import * as migration_20261127_173718_til from './20261127_173718_til';
import * as migration_20261202_135334_til_cover_image from './20261202_135334_til_cover_image';
import * as migration_20261204_152055_bookshelf from './20261204_152055_bookshelf';
import * as migration_20261204_155522_bookshelf_spine_tones from './20261204_155522_bookshelf_spine_tones';

export const migrations = [
  {
    up: migration_20260806_111936_quotes.up,
    down: migration_20260806_111936_quotes.down,
    name: '20260806_111936_quotes',
  },
  {
    up: migration_20261127_173718_til.up,
    down: migration_20261127_173718_til.down,
    name: '20261127_173718_til',
  },
  {
    up: migration_20261202_135334_til_cover_image.up,
    down: migration_20261202_135334_til_cover_image.down,
    name: '20261202_135334_til_cover_image',
  },
  {
    up: migration_20261204_152055_bookshelf.up,
    down: migration_20261204_152055_bookshelf.down,
    name: '20261204_152055_bookshelf',
  },
  {
    up: migration_20261204_155522_bookshelf_spine_tones.up,
    down: migration_20261204_155522_bookshelf_spine_tones.down,
    name: '20261204_155522_bookshelf_spine_tones'
  },
];
