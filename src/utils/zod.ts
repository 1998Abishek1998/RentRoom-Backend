import * as z from 'zod';

// Fallback messages; a message set on the schema itself takes precedence
z.config({
  customError: (issue) => {
    if (issue.code === 'invalid_type') {
      return issue.input === undefined || issue.input === null ? 'required' : 'invalid value';
    }
    if (issue.code === 'too_small' && issue.origin === 'string') {
      return `should contain at least ${issue.minimum} characters`;
    }
    if (issue.code === 'too_big' && issue.origin === 'string') {
      return `should contain at most ${issue.maximum} characters`;
    }
    return undefined;
  },
});

export default z;
