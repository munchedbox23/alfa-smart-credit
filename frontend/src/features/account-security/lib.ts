const MIN_LENGTH = 8;

export interface IPasswordChecks {
  length: boolean;
  mix: boolean;
  same: boolean;
}

export function checkPassword(current: string, next: string): IPasswordChecks {
  return {
    length: next.length >= MIN_LENGTH,
    mix: /\p{L}/u.test(next) && /\d/.test(next),
    same: next.length > 0 && next !== current,
  };
}

export function isStrong(checks: IPasswordChecks) {
  return checks.length && checks.mix && checks.same;
}
