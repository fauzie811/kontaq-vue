import * as z from 'zod';

/** A text field that has to be filled in, whether it was never touched, emptied or null. */
export const requiredText = (message) => z.string(message).min(1, message);

/**
 * Lets vee-validate 4 use a Zod 4 schema: its own adapter only supports Zod 3.
 * vee-validate 5 accepts Zod schemas directly, so this can go once we use that.
 */
export function toFormSchema(schema) {
  return {
    __type: 'VVTypedSchema',
    async parse(values) {
      const { data, error } = await schema.safeParseAsync(values);
      const errors = error?.issues.map(({ path, message }) => ({ path: path.join('.'), errors: [message] })) ?? [];

      return { value: data, errors };
    },
  };
}
