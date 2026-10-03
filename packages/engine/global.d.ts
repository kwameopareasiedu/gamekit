// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type AnyObject = Record<string, Any>;

type Writable<T> = { -readonly [P in keyof T]: T[P] };

type NonEmptyString<T extends string> = "" extends T ? never : T;
