// Complete builds people can start from. The tests make sure each one actually fits together.
import { byId } from './catalog.js';

const make = (id, name, line, ...ids) => ({
  id, name, line,
  build: Object.fromEntries(ids.map((i) => [byId.get(i).slot, byId.get(i)])),
});

export const STARTERS = [
  make('daily', 'The Daily', 'Get to work, get home, never think about it.', 'evo40', 'cal3', 'caguama', 'f6354-190', 'bn-belt', 'p12s4p', 'fs67', 'enc-flat', 'vx4pro'),
  make('surfer', 'Sidewalk Surfer', 'Springy, quiet and all about the carve.', 'vanguard', 'paris180', 'caguama', 'f6354-140', 'belt-paris', 'p10s4p', 'fs67', 'enc-vanguard', 'vx4pro'),
  make('stubby', 'Stubby', 'Short enough to stash under a cafe table.', 'omakase', 'cal2', 'kegel', 'f6354-190', 'bn-belt', 'p10s2p', 'fs66mini', 'enc-shorty', 'vx1'),
  make('hill', 'Hill Eater', 'Gears, big motors and no fear of San Francisco.', 'evo40', 'bn220', 'superfly', 'f6374-140', 'm1', 'p12s4p45', 'dv6pro', 'enc-flat', 'puck'),
  make('dirt', 'Dirt Nap', 'Air tires for grass, gravel and awful pavement.', 'evo40', 'bn270', 'air6', 'f6384-190', 'belt-at', 'p12s6p', 'fs75100', 'enc-deep', 'vx4pro'),
];
