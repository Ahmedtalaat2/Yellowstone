import * as migration_20261126_080138_initial from './20261126_080138_initial';
import * as migration_20261128_080220_roles from './20261128_080220_roles';
import * as migration_20261128_133028_rating from './20261128_133028_rating';
import * as migration_20261128_153009_likes from './20261128_153009_likes';
import * as migration_20261128_195302_admin_brief from './20261128_195302_admin_brief';

export const migrations = [
  {
    up: migration_20261126_080138_initial.up,
    down: migration_20261126_080138_initial.down,
    name: '20261126_080138_initial',
  },
  {
    up: migration_20261128_080220_roles.up,
    down: migration_20261128_080220_roles.down,
    name: '20261128_080220_roles',
  },
  {
    up: migration_20261128_133028_rating.up,
    down: migration_20261128_133028_rating.down,
    name: '20261128_133028_rating',
  },
  {
    up: migration_20261128_153009_likes.up,
    down: migration_20261128_153009_likes.down,
    name: '20261128_153009_likes',
  },
  {
    up: migration_20261128_195302_admin_brief.up,
    down: migration_20261128_195302_admin_brief.down,
    name: '20261128_195302_admin_brief'
  },
];
