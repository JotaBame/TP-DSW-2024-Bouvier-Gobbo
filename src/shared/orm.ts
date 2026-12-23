import { MikroORM } from '@mikro-orm/mysql';
import config from '../mikro-orm.config.js'; // .js is correct here

export const orm = await MikroORM.init(config);
