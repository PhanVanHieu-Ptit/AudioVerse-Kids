import type { ValidateFunction } from 'ajv';
import type { Lesson } from '../../types/lesson';

declare const validate: ValidateFunction<Lesson>;
export = validate;
