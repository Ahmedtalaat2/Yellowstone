import * as migration_20261126_080138_initial from './20261126_080138_initial';

export const migrations = [
  {
    up: migration_20261126_080138_initial.up,
    down: migration_20261126_080138_initial.down,
    name: '20261126_080138_initial'
  },
];
