import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseOptions } from './options';

// Entry point for the TypeORM migration commands only. The API connects through Database.
const url = process.env.NT_DATABASE_URL;
if (!url) throw new Error('Set NT_DATABASE_URL before running migrations');

export default new DataSource(databaseOptions(url));
